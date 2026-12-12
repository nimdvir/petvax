-- Keep inquiries separate from clinical records until staff verifies identity.
create table public.visit_leads (
  id uuid primary key,
  created_at timestamptz not null default now(),
  name text not null check(length(name) between 1 and 90),
  method public.contact_method not null,
  contact text not null check(length(contact) between 7 and 254),
  species text not null check(species in ('cat','dog','both')),
  service text not null check(service in ('vaccine','multiple','chip','unsure')),
  timing text not null check(length(timing)<=100),
  message text not null check(length(message)<=500),
  source text not null, utm text not null,
  consent_version text not null default 'hk-request-v1',
  status text not null default 'new' check(status in ('new','contacted','scheduled','closed')),
  updated_at timestamptz not null default now()
);
create index visit_leads_status_date on public.visit_leads(status,created_at desc);
create trigger lead_time before update on public.visit_leads for each row execute function private.set_updated_at();
alter table public.visit_leads enable row level security;
revoke all on public.visit_leads from public, anon, authenticated;
grant select, update(status) on public.visit_leads to authenticated;
create policy lead_read on public.visit_leads for select to authenticated using ((select private.is_staff()));
create policy lead_change on public.visit_leads for update to authenticated using ((select private.is_staff())) with check ((select private.is_staff()));
create function private.log_lead_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
  perform private.write_audit(lower(tg_op),tg_table_name,new.id::text,jsonb_build_object('status',new.status));
  return null;
end $$;
create trigger lead_audit after insert or update of status on public.visit_leads for each row execute function private.log_lead_change();

-- One durable notification per lead. Overdue leases can be retried after a worker crash.
create table public.lead_notifications (
  lead_id uuid primary key references public.visit_leads(id),
  attempts integer not null default 0,
  available_at timestamptz not null default now(),
  delivered_at timestamptz,
  state text not null default 'pending' check(state in ('pending','sending','sent','failed'))
);
alter table public.lead_notifications enable row level security;
revoke all on public.lead_notifications from public,anon,authenticated;
grant select on public.lead_notifications to authenticated;
create policy delivery_read on public.lead_notifications for select to authenticated using ((select private.is_staff()));
grant select,insert on public.visit_leads to service_role;
grant select,insert,update on public.lead_notifications to service_role;
create function public.receive_visit_lead(payload jsonb) returns boolean language plpgsql security invoker set search_path='' as $$
declare lead_key uuid := (payload->>'key')::uuid;
begin
  if payload->>'consent' is distinct from 'yes' or payload->>'area' is distinct from 'Hell’s Kitchen' then
    raise exception 'Invalid request';
  end if;
  insert into public.visit_leads(id,name,method,contact,species,service,timing,message,source,utm)
  values(lead_key,payload->>'name',(payload->>'method')::public.contact_method,payload->>'contact',payload->>'species',
    payload->>'service',payload->>'timing',payload->>'message',payload->>'source',payload->>'utm')
  on conflict(id) do nothing;
  if not found then return false; end if;
  insert into public.lead_notifications(lead_id) values(lead_key);
  return true;
end $$;
create function public.claim_lead_notification() returns table(lead_id uuid,attempts int)
language sql security invoker set search_path='' as $$
  update public.lead_notifications j set state='sending',attempts=j.attempts+1,available_at=now()+interval '10 minutes'
  where j.lead_id=(select q.lead_id from public.lead_notifications q
    where q.state in ('pending','sending') and q.available_at<=now()
    order by q.available_at limit 1 for update skip locked)
  returning j.lead_id,j.attempts;
$$;
revoke all on function public.receive_visit_lead(jsonb),public.claim_lead_notification() from public,anon,authenticated;
grant execute on function public.receive_visit_lead(jsonb),public.claim_lead_notification() to service_role;
