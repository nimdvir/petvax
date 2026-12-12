/** Re-upload files saved by storage-backup.ts, verifying each SHA-256.  tsx scripts/storage-restore.ts <dir> */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { serviceClient } from "./_env";

async function main() {
  const dir = process.argv[2];
  if (!dir) throw new Error("Usage: storage-restore.ts <dir>");
  const { db } = serviceClient();
  const manifest = JSON.parse(readFileSync(path.join(dir, "manifest.json"), "utf8")) as { bucket: string; path: string; sha256: string; contentType: string }[];
  const buckets = new Set(["consent-signatures", "certificates", "documents", "staff-signatures"]);
  let ok = 0;
  for (const m of manifest) {
    if (!buckets.has(m.bucket) || m.path.split(/[\\/]/).some(part => !part || part === "." || part === "..")) {
      throw new Error("Invalid storage manifest path");
    }
    const bytes = readFileSync(path.join(dir, m.bucket, m.path));
    if (createHash("sha256").update(bytes).digest("hex") !== m.sha256) throw new Error(`Checksum mismatch in backup: ${m.bucket}/${m.path}`);
    const bucket = db.storage.from(m.bucket);
    const r = await bucket.upload(m.path, bytes, { contentType: m.contentType, upsert: false });
    // A retry may find an identical file. Never overwrite a different object.
    const restored = await bucket.download(m.path);
    if (!restored.data || createHash("sha256").update(Buffer.from(await restored.data.arrayBuffer())).digest("hex") !== m.sha256) {
      throw new Error(r.error ? "Storage upload failed or content conflicts" : "Restored file failed verification");
    }
    ok++;
  }
  console.log(`✓ ${ok} files restored`);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
