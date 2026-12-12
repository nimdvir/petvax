-- Run in the same transaction as the data import, only in a freshly migrated project.
-- Refuse a target with logins, files, requests, clinical history or non-seed activity.
do $$
declare rel record; populated boolean;
begin
  if exists(select from auth.users) or exists(select from storage.objects) then
    raise exception 'Restore requires a fresh target without logins or stored objects';
  end if;
  for rel in select tablename from pg_tables where schemaname='public' order by tablename loop
    execute format('lock table public.%I in share row exclusive mode nowait',rel.tablename);
    if rel.tablename in ('app_settings','vaccine_products','audit_events') then continue; end if;
    execute format('select exists(select from public.%I)',rel.tablename) into populated;
    if populated then raise exception 'Restore refused. Existing rows in %',rel.tablename; end if;
  end loop;
  if (select count(*) from public.app_settings)>1 or (select count(*) from public.vaccine_products)>11
    or (select count(*) from public.audit_events)>13 or exists(
      select from public.audit_events where actor_id is not null or table_name not in ('app_settings','vaccine_products')
    ) then raise exception 'Restore refused. Unexpected settings, stock or audit activity'; end if;
end $$;
-- Only seed tables are replaced. Never cascade into clinical or operational tables.
set local session_replication_role = replica;
delete from public.app_settings;
delete from public.vaccine_products;
delete from public.audit_events;
