-- Opt in per product and lot. No attempt to reconstruct stock from historical records.
create table public.stock_lots (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.vaccine_products(id),
  lot text not null check(length(lot) between 1 and 100),
  expires date not null,
  balance integer not null default 0,
  unique(product_id,lot)
);
create table public.stock_movements (
  id uuid primary key,
  stock_id uuid not null references public.stock_lots(id),
  delta integer not null check(delta<>0),
  reason text not null check(length(reason) between 1 and 180),
  vaccination_id uuid unique references public.vaccinations(id),
  actor uuid not null references auth.users(id),
  recorded_at timestamptz not null default now()
);
alter table public.stock_lots enable row level security;
alter table public.stock_movements enable row level security;
revoke all on public.stock_lots,public.stock_movements from public,anon,authenticated;
grant select on public.stock_lots,public.stock_movements to authenticated,service_role;
create policy stock_read on public.stock_lots for select to authenticated using ((select private.is_staff()));
create policy stock_history on public.stock_movements for select to authenticated using ((select private.has_role('{vet,admin}')));

create function public.adjust_stock(p_key uuid,p_product uuid,p_lot text,p_expiry date,p_change integer,p_reason text)
returns void language plpgsql security definer set search_path='' as $$
declare l public.stock_lots%rowtype;
begin
  if not private.has_role('{vet,admin}') then raise exception 'Not authorized'; end if;
  if p_change not between -10000 and 10000 or p_change=0 then raise exception 'Invalid change'; end if;
  insert into public.stock_lots(product_id,lot,expires) values(p_product,upper(trim(p_lot)),p_expiry)
    on conflict(product_id,lot) do nothing;
  select * into strict l from public.stock_lots where product_id=p_product and lot=upper(trim(p_lot)) for update;
  if l.expires<>p_expiry then raise exception 'Lot expiry mismatch'; end if;
  insert into public.stock_movements(id,stock_id,delta,reason,actor)
    values(p_key,l.id,p_change,trim(p_reason),auth.uid()) on conflict(id) do nothing;
  if not found then
    if not exists(select from public.stock_movements where id=p_key and stock_id=l.id and delta=p_change
      and reason=trim(p_reason) and actor=auth.uid()) then raise exception 'Request key reused'; end if;
    return;
  end if;
  update public.stock_lots set balance=balance+p_change where id=l.id;
end $$;
revoke all on function public.adjust_stock(uuid,uuid,text,date,integer,text) from public,anon;
grant execute on function public.adjust_stock(uuid,uuid,text,date,integer,text) to authenticated;

-- Do not prevent recording care if the ledger is behind. Negative balances require reconciliation.
create function private.track_recorded_dose() returns trigger language plpgsql security definer set search_path='' as $$
declare stock uuid;
begin
  if new.source<>'staff' or new.administered_elsewhere or new.status<>'active' or
      new.supersedes_id is not null or new.lot_number is null or auth.uid() is null then return null; end if;
  select id into stock from public.stock_lots where product_id=new.product_id and lot=upper(trim(new.lot_number)) for update;
  if stock is null then return null; end if;
  insert into public.stock_movements(id,stock_id,delta,reason,vaccination_id,actor)
    values(gen_random_uuid(),stock,-1,'Recorded dose',new.id,auth.uid()) on conflict(vaccination_id) do nothing;
  if found then update public.stock_lots set balance=balance-1 where id=stock; end if;
  return null;
end $$;
create trigger staff_dose_stock after insert on public.vaccinations for each row execute function private.track_recorded_dose();

-- Live queue of staff review dates. No consent to message is inferred from a due date.
create view public.followup_queue with (security_invoker=true) as
  select v.id as vaccination_id,v.pet_id,v.owner_id,v.next_due_on,
    step.days_before, v.next_due_on-step.days_before as review_on
  from public.vaccinations v join public.pets p on p.id=v.pet_id
    join public.owners o on o.id=v.owner_id
    cross join (values (30),(7),(0),(-14)) as step(days_before)
  where v.status='active' and v.source='staff' and not v.administered_elsewhere
    and v.next_due_on is not null and not p.deceased and o.merged_into_id is null
    and not exists(select from public.vaccinations later where later.pet_id=v.pet_id and later.status='active'
      and later.vaccine_type=v.vaccine_type and later.administered_on>v.administered_on);
revoke all on public.followup_queue from public,anon,authenticated;
grant select on public.followup_queue to authenticated,service_role;
