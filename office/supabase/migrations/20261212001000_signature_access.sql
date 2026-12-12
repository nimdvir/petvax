-- Existing verification links remain valid. New codes use 192 bits.
alter table public.certificates alter column verification_code set default encode(extensions.gen_random_bytes(24),'hex');
alter policy "staff read office files" on storage.objects using (
  (bucket_id in ('consent-signatures','certificates','documents') and (select private.is_staff()))
  or (bucket_id='staff-signatures' and (select private.has_role('{vet}'))
        and split_part(name,'/',1)=(select auth.uid())::text)
);
