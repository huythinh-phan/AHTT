-- audit_log.actor is ON DELETE SET NULL, but the append-only trigger rejected that update, so an
-- admin account with log entries could never be removed. Allow exactly that one change.
create or replace function public.audit_log_append_only() returns trigger
  language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.actor is null
     and (to_jsonb(new) - 'actor') = (to_jsonb(old) - 'actor') then
    return new;
  end if;
  raise exception 'audit_log is append-only';
end;
$$;
