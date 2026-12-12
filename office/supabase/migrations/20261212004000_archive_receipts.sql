-- Retain the Drive identity alongside existing URLs. No historical files are moved.
alter table public.drive_archive_log add column drive_file_id text;
create view public.pending_archives with (security_invoker=true) as
  select q.* from (
    select 'submission'::text as kind,id,0 as revision,submitted_at as saved_at from public.intake_submissions
    union all
    select 'certificate',id,0,issued_at from public.certificates where pdf_path is not null
    union all
    select 'soap',soap_note_id,revision,edited_at from public.soap_note_revisions where status in ('final','amended')
  ) q where not exists (
    select from public.drive_archive_log a
    where a.kind=q.kind and a.record_id=q.id and a.status='saved' and coalesce(a.revision_no,0)=q.revision
  );
revoke all on public.pending_archives from public, anon, authenticated;
grant select on public.pending_archives to service_role;
