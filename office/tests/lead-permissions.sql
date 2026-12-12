-- Run in a disposable, migrated database. No real records or network access required.
begin;
set local role service_role;
do $$
declare
  request jsonb := '{"key":"72cedfc3-de81-405b-8a01-922ea89764c0","area":"Hell’s Kitchen","name":"Test","method":"email","contact":"test@example.invalid","consent":"yes","species":"cat","service":"vaccine","timing":"","message":"","source":"Maps","utm":"gbp"}';
begin
  assert public.receive_visit_lead(request);
  assert not public.receive_visit_lead(request);
  assert (select count(*) from public.visit_leads)=1;
  assert (select count(*) from public.lead_notifications)=1;
  assert (select attempts from public.claim_lead_notification())=1;
  assert not exists(select from public.claim_lead_notification());
  update public.lead_notifications set available_at=now()-interval '1 second';
  assert (select attempts from public.claim_lead_notification())=2;
  update public.lead_notifications set state='sent',delivered_at=now();
  assert not exists(select from public.claim_lead_notification());
end $$;
reset role;
do $$ begin
  assert not has_function_privilege('anon','public.receive_visit_lead(jsonb)','EXECUTE');
  assert not has_function_privilege('authenticated','public.claim_lead_notification()','EXECUTE');
  assert not has_table_privilege('anon','public.visit_leads','SELECT');
  assert not has_column_privilege('authenticated','public.visit_leads','contact','UPDATE');
  assert not exists(select from public.audit_events where table_name='visit_leads' and details::text like '%@%');
end $$;
set local role authenticated;
do $$ begin assert not exists(select from public.visit_leads); end $$;
reset role;
insert into auth.users(id,email) values('d4b787ea-da5f-4547-b502-29e9a80cae56','staff@example.invalid');
insert into public.staff_profiles(user_id,email,full_name) values('d4b787ea-da5f-4547-b502-29e9a80cae56','staff@example.invalid','Test staff');
set local role authenticated;
set local "request.jwt.claim.sub"='d4b787ea-da5f-4547-b502-29e9a80cae56';
do $$ begin
  assert (select count(*) from public.visit_leads)=1;
  update public.visit_leads set status='contacted' where status='new';
  assert (select status from public.visit_leads)='contacted';
end $$;
rollback;
