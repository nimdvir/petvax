#!/usr/bin/env bash
# Restore a backup made by backup.sh into a database whose schema was created from supabase/migrations
# (a fresh project, a branch, or `supabase db reset` locally). Never point this at a database that holds
# records you want to keep: it replaces the seeded settings and vaccine list with the backup's.
#   scripts/restore.sh backups/<timestamp>                 # local stack
#   SUPABASE_DB_URL=... NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SECRET_KEY=... scripts/restore.sh backups/<timestamp>
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
source scripts/backup-target.sh
DIR="${1:?usage: restore.sh <backup dir>}"
( cd "$DIR" && sha256sum --quiet -c SHA256SUMS ) || { echo "Backup checksum verification failed"; exit 1; }

run_psql() {
  if [[ -n "${SUPABASE_DB_URL:-}" ]]; then psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -q "$@";
  else docker exec -i supabase_db_petvax-office psql -U postgres -d postgres -v ON_ERROR_STOP=1 -q "$@"; fi
}
# The emptiness check and SQL import commit together. A failed import rolls back the seed changes.
test -s "$DIR/data.sql"
test -s "$DIR/storage/manifest.json"
{ cat scripts/restore-empty.sql; cat "$DIR/data.sql"; } | run_psql --single-transaction -f -
npx tsx scripts/storage-restore.ts "$DIR/storage"
echo "✓ Restored from $DIR"
