-- A preference or a signed clinical consent alone never authorizes reminders.
alter table public.owners
  add column reminder_choice text not null default 'unknown'
    check (reminder_choice in ('unknown','opted_out','email','text','phone')),
  add column reminder_changed_at timestamptz,
  add column reminder_changed_by uuid references auth.users(id);

create function private.check_reminder_choice() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if tg_op='INSERT' then
    new.reminder_choice:='unknown';
    new.reminder_changed_at:=null;
    new.reminder_changed_by:=null;
    return new;
  end if;
  new.reminder_changed_at:=old.reminder_changed_at;
  new.reminder_changed_by:=old.reminder_changed_by;
  if new.reminder_choice is distinct from old.reminder_choice then
    if not private.is_staff() then raise exception 'Staff confirmation required'; end if;
    if (new.reminder_choice='email' and nullif(trim(new.email),'') is null)
        or (new.reminder_choice in ('phone','text') and nullif(trim(new.phone),'') is null) then
      raise exception 'Missing reminder contact';
    end if;
  elsif (old.reminder_choice='email' and new.email is distinct from old.email)
        or (old.reminder_choice in ('phone','text') and new.phone is distinct from old.phone) then
    new.reminder_choice:='unknown';
  else
    return new;
  end if;
  new.reminder_changed_at:=clock_timestamp();
  new.reminder_changed_by:=auth.uid();
  return new;
end $$;
create trigger check_reminders before insert or update on public.owners
  for each row execute function private.check_reminder_choice();

-- A new visit time requires a fresh confirmation. Existing evidence remains in the audit log.
create function private.reset_schedule_flags() returns trigger language plpgsql set search_path='' as $$
begin
  if old.starts_at is distinct from new.starts_at then
    new.reminder_sent_at:=null;
    new.client_confirmed_at:=null;
  end if;
  return new;
end $$;
create trigger reset_schedule_flags before update of starts_at on public.appointments
  for each row execute function private.reset_schedule_flags();

-- Retain every historical hash. New events record changed keys and workflow states
-- without copying answers, contacts, credentials or medical text into another table.
create or replace function private.audit_row()
returns trigger language plpgsql security definer set search_path='' as $$
declare
  current_row jsonb := case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end;
  previous_row jsonb := case when tg_op='UPDATE' then to_jsonb(old) else '{}'::jsonb end;
  changed jsonb;
begin
  select jsonb_object_agg(k, case when k in ('status','revision','version','reminder_choice','active','role')
    then jsonb_build_object('from',previous_row->k,'to',v) else 'true'::jsonb end)
    into changed from jsonb_each(current_row) as fields(k,v)
    where k<>'updated_at' and v is distinct from previous_row->k;
  if changed is null then return null; end if;
  perform private.write_audit(lower(tg_op),tg_table_name,
    coalesce(current_row->>'id',current_row->>'user_id',current_row->>'pet_id',current_row->>'appointment_id',current_row->>'certificate_id'),
    jsonb_build_object('changes',changed));
  return null;
end $$;
