-- Synthetic local drill only. Include new Office tables automatically.
select format(
  $q$select %L, count(*), md5(coalesce(string_agg(x::text, '|' order by x::text), '')) from %I.%I x$q$,
  schemaname || '.' || tablename, schemaname, tablename
) from pg_tables
where schemaname='public' or (schemaname='auth' and tablename='users')
order by schemaname,tablename
\gexec
