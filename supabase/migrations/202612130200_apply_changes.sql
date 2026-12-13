-- One audited, atomic write path for everything inside a tournament. The server loads the state,
-- computes the change with the pure functions in src/domain, then sends the row operations here.
-- `revision` makes that safe: if anything changed since the state was loaded, nothing is written.

alter table public.tournaments add column revision integer not null default 0;

create function public.bump_tournament_revision() returns trigger
  language plpgsql set search_path = '' as $$
begin
  new.revision := old.revision + 1;
  return new;
end;
$$;

create trigger tournaments_bump_revision before update on public.tournaments
  for each row execute function public.bump_tournament_revision();

-- p_ops: [{"table": t, "insert": [row, ...]}              all rows with the same keys
--        | {"table": t, "update": {col: val}, "where": {col: val}}
--        | {"table": t, "delete": {col: val}}]            conditions are equality, joined by AND
-- p_log: [{"action", "entity", "entity_id", "before", "after", "reason"}]
create function public.apply_tournament_changes(
  p_tournament_id uuid,
  p_expected_revision integer,
  p_ops jsonb,
  p_actor uuid,
  p_log jsonb
) returns void
  language plpgsql set search_path = '' as $$
declare
  current_revision integer;
  op jsonb;
  tbl text;
  cols text;
  assignments text;
  conditions text;
begin
  select revision into current_revision from public.tournaments
    where id = p_tournament_id for update;
  if not found then
    raise exception 'TOURNAMENT_NOT_FOUND';
  end if;
  if current_revision <> p_expected_revision then
    raise exception 'TOURNAMENT_CHANGED';
  end if;

  for op in select value from jsonb_array_elements(p_ops) loop
    tbl := op ->> 'table';
    if tbl is null or tbl <> all (array[
      'tournaments', 'players', 'player_rank_history', 'registrations', 'registration_private',
      'groups', 'group_members', 'matches', 'set_scores', 'draw_logs', 'placements'
    ]) then
      raise exception 'table not allowed: %', tbl;
    end if;

    if op ? 'insert' then
      select string_agg(format('%I', key), ', ') into cols
        from jsonb_object_keys(op -> 'insert' -> 0) key;
      if cols is null then continue; end if;
      execute format(
        'insert into public.%1$I (%2$s) select %2$s from jsonb_populate_recordset(null::public.%1$I, $1)',
        tbl, cols
      ) using op -> 'insert';
    else
      select string_agg(format('t.%1$I = w.%1$I', key), ' and ') into conditions
        from jsonb_object_keys(coalesce(op -> 'where', op -> 'delete')) key;
      if conditions is null then
        raise exception 'update or delete without a condition';
      end if;
      if op ? 'update' then
        select string_agg(format('%1$I = s.%1$I', key), ', ') into assignments
          from jsonb_object_keys(op -> 'update') key;
        execute format(
          'update public.%1$I t set %2$s from jsonb_populate_record(null::public.%1$I, $1) s, '
          'jsonb_populate_record(null::public.%1$I, $2) w where %3$s',
          tbl, assignments, conditions
        ) using op -> 'update', op -> 'where';
      else
        execute format(
          'delete from public.%1$I t using jsonb_populate_record(null::public.%1$I, $1) w where %2$s',
          tbl, conditions
        ) using op -> 'delete';
      end if;
    end if;
  end loop;

  insert into public.audit_log (actor, action, entity, entity_id, before, after, reason)
  select p_actor, l.action, l.entity, l.entity_id, l.before, l.after, l.reason
  from jsonb_populate_recordset(null::public.audit_log, p_log) l;

  -- The trigger raises the revision, so a second write based on the same state is refused.
  update public.tournaments set revision = revision where id = p_tournament_id;
end;
$$;

-- Deletes phone numbers and dorm clusters past their retention date (A-08). Returns how many.
create function public.purge_expired_contacts() returns integer
  language plpgsql set search_path = '' as $$
declare
  purged integer;
begin
  update public.registration_private set phone = null, cluster = null
    where purge_after < now() and (phone is not null or cluster is not null);
  get diagnostics purged = row_count;
  if purged > 0 then
    insert into public.audit_log (action, entity, after)
    values ('privacy.purge', 'registration_private', jsonb_build_object('count', purged));
  end if;
  return purged;
end;
$$;

revoke execute on function
  public.bump_tournament_revision(),
  public.apply_tournament_changes(uuid, integer, jsonb, uuid, jsonb),
  public.purge_expired_contacts()
from public, anon, authenticated;
grant execute on function
  public.apply_tournament_changes(uuid, integer, jsonb, uuid, jsonb),
  public.purge_expired_contacts()
to service_role;
