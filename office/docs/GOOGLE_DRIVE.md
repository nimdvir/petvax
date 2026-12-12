# Google Drive archive

After configuration and owner approval, Office archives submissions, finalized SOAP revisions and certificates in a restricted medical records folder. Keep the parent separate from shared marketing and finance folders.

```
Approved restricted parent/
└── PetVax Office archive/
    ├── index.csv                      ← one line per saved file (date, type, client, pets, details, status, links, SHA-256)
    ├── Form submissions/2026/2026-11/
    │   └── 2026-11-15 0930 - Rivera, Dana - Rex & Miso - PetVax New Visit Form (70aa8d2a).pdf
    ├── SOAP notes/2026/2026-11/
    │   └── 2026-11-15 - Rex - Rivera, Dana - SOAP revision 2 - 70aa8d2a.pdf
    └── Certificates/2026/2026-11/
        └── PVX-2026-001001 - Rex - Rivera, Dana - 2026-11-15.pdf
```

- **Form submission PDFs** contain every answer, the exact consent wording, the drawn signature, the time, and the
  fingerprints (hashes) that prove the record wasn't changed.
- **Finalized SOAP PDFs** show the visit, recorded vitals/BCS, SOAP sections, clinician, and exact signed-off revision. Every dated amendment becomes a separate PDF; drafts remain inside Office.
- **Certificate PDFs** are the exact files stored in Office (byte-for-byte identical).
- Revisions stay under the visit month even if amended later. Each successful new receipt records the Drive ID in Office. Earlier receipts are preserved. Review errors in Office settings before retrying. The catch-up queue selects unsaved entries in order across record types.
- The script verifies byte equality before reusing a name and can repair a missing CSV line. A mismatch requires manual review. Never overwrite a conflicting clinical file. Keep both the PDFs and the index restricted.

## Configuration and verification

1. Review account ownership, permission inheritance, retention, quotas and the Apps Script access model. Approve the account and a dedicated destination. Use a separate synthetic folder and separate credentials for any test. Do not deploy the script or connect a live store before authorization.
2. Use [the archive script](../integrations/google-drive-archive.gs) in an Apps Script project controlled by the authorized account. Set the script properties ARCHIVE_ROOT_ID to the restricted parent ID and ARCHIVE_SECRET to a unique high-entropy secret. Keep all credentials in protected settings. Missing configuration prevents saving.
3. Apply the archive receipt migration in the isolated database. For an authorized deployment set DRIVE_ARCHIVE_URL to the approved web app endpoint and DRIVE_ARCHIVE_SECRET to the matching secret on the Office server. Do not share production values with previews. This integration requires server POST access and a script identity able to write to the folder. Review the exposure of the endpoint and the required OAuth scope before enabling it.
4. Verify a synthetic submission, two clinical revisions across a month boundary, a certificate and an interrupted retry. Compare the stored ID, permissions, bytes, index row and Office receipt. Never use a connected indicator alone as evidence of delivery. Approve historical backfill separately.
5. Disable new writes by removing the Office archive configuration. Keep previous receipts, file IDs and permissions intact.
