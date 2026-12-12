-- Attribute a visit only after staff explicitly match an existing appointment.
alter table public.visit_leads
  add column appointment_id uuid unique references public.appointments(id) on delete set null;
grant update(appointment_id) on public.visit_leads to authenticated;

create view public.request_outcomes with (security_invoker=true) as
with recent as (
  select case
    when l.source in ('Google','Maps','AI assistant','Yelp','Bing','Social','Referral','Other') then l.source
    when l.utm='gbp' then 'Maps'
    when l.utm='chatgpt' then 'AI assistant'
    when l.utm='instagram' then 'Social'
    when l.utm in ('google','bing','yelp','referral') then initcap(l.utm)
    else 'Unknown' end as channel,
    a.status as outcome
  from public.visit_leads l left join public.appointments a on a.id=l.appointment_id
  where l.created_at >= now()-interval '90 days' and l.created_at <= now()
)
select channel, count(*) as requests,
  count(outcome) as linked,
  count(*) filter (where outcome='confirmed') as confirmed,
  count(*) filter (where outcome='completed') as completed
from recent group by channel;
revoke all on public.request_outcomes from public,anon,authenticated;
grant select on public.request_outcomes to authenticated;
