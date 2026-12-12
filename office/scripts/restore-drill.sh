#!/usr/bin/env bash
# LOCAL ONLY. Proves a backup can be restored: fingerprint → backup → wipe → restore → compare.
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
source scripts/backup-target.sh
if [[ -n "${SUPABASE_DB_URL:-}" ]]; then echo "restore-drill only runs against the local stack"; exit 1; fi
PSQL=(docker exec -i supabase_db_petvax-office psql -U postgres -d postgres -tA -v ON_ERROR_STOP=1)
before=$("${PSQL[@]}" -q -f - < scripts/snapshot.sql)
[[ -n "$before" ]] || { echo "no data"; exit 1; }
DIR="backups/drill-$(date -u +%Y%m%dT%H%M%SZ)"
scripts/backup.sh "$DIR" >/dev/null
echo "• backup taken ($DIR)"
npx supabase db reset </dev/null >/dev/null 2>&1
echo "• local database wiped and rebuilt from migrations"
scripts/restore.sh "$DIR" >/dev/null
after=$("${PSQL[@]}" -q -f - < scripts/snapshot.sql)
if [[ "$before" != "$after" ]]; then echo "✗ Restored data differs:"; diff <(echo "$before") <(echo "$after"); exit 1; fi
echo "• all table fingerprints identical:"; echo "$before" | sed 's/^/    /'
broken=$("${PSQL[@]}" -c "select coalesce(private.verify_audit_chain()::text, 'intact')")
echo "• audit hash chain: $broken"; [[ "$broken" == "intact" ]] || exit 1
chain=$("${PSQL[@]}" -c "select count(*) from (select record_hash, prev_hash, lag(record_hash) over (order by created_at, id) as expected from public.signed_consents) c where prev_hash is distinct from expected")
echo "• consent hash chain breaks: $chain"; [[ "$chain" == "0" ]] || exit 1
npx tsx -e '
import { createHash } from "node:crypto";
import { serviceClient } from "./scripts/_env";
(async () => {
  const { db } = serviceClient();
  let n = 0;
  for (const c of (await db.from("signed_consents").select("signature_path, signature_sha256")).data ?? []) {
    if (!c.signature_path) continue;
    const f = await db.storage.from("consent-signatures").download(c.signature_path);
    const h = createHash("sha256").update(Buffer.from(await f.data!.arrayBuffer())).digest("hex");
    if (h !== c.signature_sha256) throw new Error("signature mismatch " + c.signature_path); n++;
  }
  for (const c of (await db.from("certificates").select("pdf_path, pdf_sha256")).data ?? []) {
    if (!c.pdf_path) continue;
    const f = await db.storage.from("certificates").download(c.pdf_path);
    const h = createHash("sha256").update(Buffer.from(await f.data!.arrayBuffer())).digest("hex");
    if (h !== c.pdf_sha256) throw new Error("certificate mismatch " + c.pdf_path); n++;
  }
  console.log("• " + n + " signature images and certificate PDFs match their recorded SHA-256");
})().catch((e) => { console.error("✗", e.message); process.exit(1); });'
echo "✓ Restore drill passed"
