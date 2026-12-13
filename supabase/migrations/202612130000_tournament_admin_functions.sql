-- Admin writes for tournaments. Each function changes the row and appends to audit_log in one
-- transaction, so a change can never exist without its log entry (docs/05 §2.4, FR-A3).
-- Authorization is checked by the Next.js server before calling; only service_role may execute.

create function public.create_tournament(p_data jsonb, p_actor uuid) returns uuid
  language plpgsql set search_path = '' as $$
declare
  created public.tournaments;
begin
  insert into public.tournaments
    (slug, name, edition, starts_at, venue, description, registration_fee, config)
  select d.slug, d.name, d.edition, d.starts_at, d.venue, d.description, d.registration_fee, d.config
  from jsonb_populate_record(null::public.tournaments, p_data) d
  returning * into created;

  insert into public.audit_log (actor, action, entity, entity_id, after)
  values (p_actor, 'tournament.create', 'tournament', created.id, to_jsonb(created));
  return created.id;
end;
$$;

-- Applies the keys present in p_patch. p_expected_status guards against acting on a stale page:
-- if someone moved the tournament meanwhile, nothing is written.
create function public.update_tournament(
  p_id uuid,
  p_expected_status public.tournament_status,
  p_patch jsonb,
  p_actor uuid,
  p_action text,
  p_reason text default null
) returns void
  language plpgsql set search_path = '' as $$
declare
  old_row public.tournaments;
  new_row public.tournaments;
  changed_before jsonb;
  changed_after jsonb;
begin
  if p_patch ?| array['id', 'slug', 'created_at'] then
    raise exception 'immutable tournament column in patch';
  end if;

  select * into old_row from public.tournaments where id = p_id for update;
  if not found then
    raise exception 'TOURNAMENT_NOT_FOUND';
  end if;
  if old_row.status <> p_expected_status then
    raise exception 'TOURNAMENT_STATUS_CHANGED';
  end if;

  new_row := jsonb_populate_record(old_row, p_patch);
  select jsonb_object_agg(o.key, o.value), jsonb_object_agg(o.key, n.value)
    into changed_before, changed_after
  from jsonb_each(to_jsonb(old_row)) o
  join jsonb_each(to_jsonb(new_row)) n on n.key = o.key
  where o.value is distinct from n.value;

  if changed_after is null then
    return; -- nothing changed, nothing to log
  end if;

  update public.tournaments set
    name = new_row.name,
    edition = new_row.edition,
    starts_at = new_row.starts_at,
    venue = new_row.venue,
    description = new_row.description,
    registration_fee = new_row.registration_fee,
    status = new_row.status,
    results_public = new_row.results_public,
    config = new_row.config,
    completed_at = new_row.completed_at
  where id = p_id;

  insert into public.audit_log (actor, action, entity, entity_id, before, after, reason)
  values (p_actor, p_action, 'tournament', p_id, changed_before, changed_after, p_reason);
end;
$$;

create function public.delete_tournament(p_id uuid, p_actor uuid) returns void
  language plpgsql set search_path = '' as $$
declare
  deleted public.tournaments;
begin
  -- These reference registrations without cascading; remove them first.
  delete from public.predictions where tournament_id = p_id;
  delete from public.placements where tournament_id = p_id;
  delete from public.matches where tournament_id = p_id;
  delete from public.groups where tournament_id = p_id;
  delete from public.tournaments where id = p_id returning * into deleted;
  if deleted.id is null then
    raise exception 'TOURNAMENT_NOT_FOUND';
  end if;

  insert into public.audit_log (actor, action, entity, entity_id, before)
  values (p_actor, 'tournament.delete', 'tournament', p_id, to_jsonb(deleted));
end;
$$;

revoke execute on function
  public.create_tournament(jsonb, uuid),
  public.update_tournament(uuid, public.tournament_status, jsonb, uuid, text, text),
  public.delete_tournament(uuid, uuid)
from public, anon, authenticated;

grant execute on function
  public.create_tournament(jsonb, uuid),
  public.update_tournament(uuid, public.tournament_status, jsonb, uuid, text, text),
  public.delete_tournament(uuid, uuid)
to service_role;
