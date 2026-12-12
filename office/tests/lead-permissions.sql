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
  assert not has_table_privilege('anon','public.request_outcomes','SELECT');
  assert not has_column_privilege('authenticated','public.visit_leads','contact','UPDATE');
  assert not exists(select from public.audit_events where table_name='visit_leads' and details::text like '%@%');
end $$;
set local role authenticated;
do $$ begin assert not exists(select from public.visit_leads); assert not exists(select from public.request_outcomes); end $$;
reset role;
insert into auth.users(id,email) values('d4b787ea-da5f-4547-b502-29e9a80cae56','staff@example.invalid');
insert into public.staff_profiles(user_id,email,full_name) values('d4b787ea-da5f-4547-b502-29e9a80cae56','staff@example.invalid','Test staff');
set local role authenticated;
set local "request.jwt.claim.sub"='d4b787ea-da5f-4547-b502-29e9a80cae56';
do $$
declare owner_key uuid; booked uuid;
begin
  assert (select count(*) from public.visit_leads)=1;
  assert exists(select from public.request_outcomes where channel='Maps' and requests=1 and linked=0);
  insert into public.owners(first_name) values('Test') returning id into owner_key;
  insert into public.appointments(owner_id,starts_at,ends_at,status)
    values (owner_key,now(),now()+interval '40 minutes','confirmed') returning id into booked;
  update public.visit_leads set appointment_id=booked;
  assert exists(select from public.request_outcomes where linked=1 and confirmed=1 and completed=0);
  update public.appointments set status='completed',completed_at=now() where id=booked;
  assert exists(select from public.request_outcomes where linked=1 and confirmed=0 and completed=1);
  update public.visit_leads set appointment_id=null;
  assert exists(select from public.request_outcomes where linked=0 and completed=0);
  update public.visit_leads set status='contacted' where status='new';
  assert (select status from public.visit_leads)='contacted';
end $$;
rollback;

-- A tracked lot, an existing dose and a correction should leave only one stock debit.
begin;
insert into auth.users(id,email) values('d4b787ea-da5f-4547-b502-29e9a80cae56','staff@example.invalid');
insert into public.staff_profiles(user_id,email,full_name,role) values('d4b787ea-da5f-4547-b502-29e9a80cae56','staff@example.invalid','Test vet','vet');
set local "request.jwt.claim.sub"='d4b787ea-da5f-4547-b502-29e9a80cae56';
set local role authenticated;
do $$
declare
  product uuid := (select id from public.vaccine_products where species='dog' limit 1);
  animal uuid; owner_key uuid; event_id uuid; request_key uuid:=gen_random_uuid();
begin
  perform public.adjust_stock(request_key,product,'test','2028-01-01',4,'Test count');
  perform public.adjust_stock(request_key,product,'test','2028-01-01',4,'Test count');
  assert (select balance from public.stock_lots)=4;
  insert into public.pets(name,species) values('Fictional','dog') returning id into animal;
  insert into public.owners(first_name) values('Synthetic') returning id into owner_key;
  insert into public.pet_owners(pet_id,owner_id) values(animal,owner_key);
  insert into public.vaccinations(pet_id,owner_id,product_id,vaccine_name,vaccine_type,administered_by,administered_on,lot_number,next_due_on)
    values(animal,owner_key,product,'Sample','Test',auth.uid(),'2026-12-10','TEST','2027-03-14') returning id into event_id;
  assert (select balance from public.stock_lots)=3;
  assert (select count(*) from public.followup_queue)=4;
  assert exists(select from public.followup_queue where review_on='2027-03-07' and days_before=7);
  insert into public.vaccinations(pet_id,owner_id,product_id,vaccine_name,vaccine_type,administered_by,administered_on,lot_number,next_due_on,supersedes_id,correction_reason)
    values(animal,owner_key,product,'Sample','Test',auth.uid(),'2026-12-10','TEST','2027-04-14',event_id,'Test');
  assert (select balance from public.stock_lots)=3;
  assert (select count(*) from public.followup_queue)=4;
  assert not exists(select from public.followup_queue where vaccination_id=event_id);
  update public.pets set deceased=true where id=animal;
  assert not exists(select from public.followup_queue);
end $$;
rollback;
