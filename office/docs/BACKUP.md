# Backups, restore and rollback

**Primary protection:** Supabase's managed backups (daily on paid plans; enable Point-in-Time Recovery for a clinic
system). **Secondary:** the logical backups below, which you control and can restore anywhere.

## Take a backup

```bash
cd office
# Hosted project (session-pooler connection string from Dashboard → Connect):
SUPABASE_DB_URL='postgresql://postgres.<ref>:<password>@<pooler-host>:5432/postgres' \
NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co SUPABASE_SECRET_KEY=sb_secret_... \
  scripts/backup.sh
```

Creates `backups/<UTC timestamp>/` with `schema.sql`, `data.sql` (all Office tables plus staff logins),
`storage/` (every signature, certificate PDF and attachment, with a SHA-256 manifest) and `SHA256SUMS`.
**It contains client and medical data:** keep it encrypted (e.g. an encrypted disk or vault) and never commit it
(`backups/` is git-ignored). Suggested: weekly, plus before every migration or import.

## Restore

Restore into a database whose schema was created from `supabase/migrations` (a new project, a branch, or a local
`supabase db reset`). Verify that the database and storage settings identify the same fresh destination. Use a trusted, encrypted backup. The local scripts derive Storage credentials from local CLI status even if hosted settings are in .env.local. The database import checks for existing accounts, files and operational rows and replaces only the migration seed data in a single transaction. It rejects unexpected activity. Keep new writes and outbound delivery disabled during recovery.

Storage runs after the SQL commit. It verifies the downloaded bytes and refuses to overwrite conflicting objects. If a storage upload stops, reconcile receipts and retry only the storage phase against that same isolated destination. Do not route clients to a partially restored instance.

```bash
SUPABASE_DB_URL=... NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SECRET_KEY=... scripts/restore.sh backups/<timestamp>
```

## Proving it works

`scripts/restore-drill.sh` (local stack only) fingerprints every table, backs up, wipes the database, rebuilds it from
migrations, restores, and checks: identical fingerprints for all tables and staff logins, intact audit and consent
hash chains, and every signature image and certificate PDF matching its recorded SHA-256. Use it only on a disposable local stack with explicit approval to reset its contents. The fingerprint covers public tables and auth.users. Hosted restoration requires separate validation.

## Rollback of a bad change

- App code: redeploy the previous version (Vercel → Deployments → Promote).
- A migration: write a new forward migration that undoes it; for data damage restore the pre-change backup into a
  new project/branch, compare, and copy back what is needed. Clinical records are append-only by design, so most
  mistakes are fixed with a correction (vaccinations), amendment (SOAP), or void (certificates), never by deleting.
