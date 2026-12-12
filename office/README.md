# PetVax Office

The private staff app for PetVax house-call vaccinations: client forms with e-signatures, clients and pets,
appointments, pre-vaccination exams (SOAP), vaccine records, and one-click PDF vaccine certificates. Finalized SOAP notes and amendments are also archived to Drive as separate PDFs once Drive is configured.
It replaces Jotform. The public website (repo root, www.petvax.org) is separate and unchanged.

**Stack:** Next.js 15 (App Router, TypeScript) · Supabase (Postgres, Auth, Storage) · Tailwind CSS · pdf-lib · Vitest · Playwright

## The everyday workflow

1. **Client fills one link on their phone** — *Forms* page → copy the "PetVax New Visit Form" link (or send a personal link from a client/appointment page). Owner, any number of pets, health questions, consent and a finger-drawn signature.
2. **It files itself** — the client, pets, signed consent and a visit request appear instantly. Returning clients are matched by email+phone (never by name alone); unclear matches are flagged for review, never merged automatically.
3. **Schedule** — *Appointments* → open the request → set date/time/clinician → *Confirm*. Overlaps for the same clinician are blocked.
4. **Exam** — on the appointment, *Start exam* per pet. The SOAP note is pre-filled with what the client told you.
5. **Vaccines** — pick the vaccine; manufacturer/lot/expiry pre-fill from the last vial you used and the next-due date is calculated.
6. **Certificate** — *Sign & generate certificate*. The PDF is built from the saved records, numbered (PVX-YYYY-NNNNNN), stored privately and fingerprinted. Download/print or email it to the client.
7. Everything stays on the pet's history page.

### Fastest way to a certificate (one screen)

*Certificates → New certificate* (also on the home page and on every pet page):

1. Tap one of **today's patients**, or search by pet name, client name or phone.
2. **Tick the vaccines given.** Manufacturer, lot, vial expiry, route and site fill in from the last vial used; the next-due
   date follows the duration. Vaccines the client asked for are pre-ticked. Optional notes print on the certificate.
3. **Sign & create certificate.** This records the visit and the vaccines and issues the signed PDF in one step. Nothing is
   saved if anything required is missing. A copy is emailed to the office and saved to Google Drive automatically.

Earlier doses of the same vaccine (puppy/kitten series) print on the certificate, and each rabies vaccine also gets a
**New York rabies certificate page** laid out like PetVax's existing form. The full exam workflow above is still there
when you want a complete SOAP note.

## Customizing forms (no code)

*Forms → Edit form*: rename questions, add/remove/reorder questions and sections, change answer types and choices,
make questions conditional ("only show when…"), choose which client/pet field an answer saves to, and edit the consent wording.
*Preview (phone)* shows exactly what clients will see. *Save draft* keeps changes private; *Publish* makes them live as a new
version. Old submissions and signatures always keep the exact version and consent text the client saw.

## Customizing certificates

*Settings*: business name, contact details (the address and phone print on rabies certificates), footer text, accent color,
and the **supervising veterinarian** (name + license number) printed next to the signer. *Settings → Staff*: each
clinician's credentials (e.g. DVM, or LVT, VTS), license number and (optional) signature image — enter these from the
license; the app never fills them in. A technician without their own license number can sign certificates; a rabies
certificate additionally needs a licensed veterinarian on it (their own license or the supervising veterinarian's).
A certificate can't be issued while required data is missing (manufacturer, lot/serial, rabies duration, licensed vet…);
optional details that are missing print as "Not recorded".

## Local development

```bash
cd office
npm ci
npm run db:start                 # local Supabase in Docker (test data only)
npx supabase status -o env       # copy API URL / publishable / secret keys into .env.local (see .env.example)
npm run create-admin -- --email you@example.com --name "Your Name" --password 'a-long-password'
npm run seed:forms               # installs the forms rebuilt from Jotform and prints their links
npm run dev
```

## Tests

| Command | What it checks |
|---|---|
| `npm test` | Form validation, record matching, time zones, Jotform mapping, PDF content (text extracted from the generated PDF) |
| `npm run test:integration` | Against the local database: Row Level Security for every role, intake/consent persistence and immutability, duplicate handling, appointments, SOAP revisions, vaccine corrections, certificate issuing, audit chain, Jotform import idempotency |
| `npm run build && npm run test:e2e` | Real browser: client fills the form on an emulated iPhone; vet schedules, examines, vaccinates, issues and emails a certificate; admin edits and publishes a form; iPad layout |
| `scripts/restore-drill.sh` | Backs up, wipes, restores, and proves every row, hash chain, signature and PDF is identical |

## More

- [docs/STATUS.md](docs/STATUS.md) — what is done, tested, partial or blocked
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — going live
- [docs/BACKUP.md](docs/BACKUP.md) — backups, restore and rollback
- [docs/JOTFORM_MIGRATION.md](docs/JOTFORM_MIGRATION.md) — importing and verifying Jotform history
- [docs/SECURITY.md](docs/SECURITY.md) — access model and safeguards
- [docs/GOOGLE_DRIVE.md](docs/GOOGLE_DRIVE.md) — automatic Google Drive archive of submissions and certificates

## Appointment inquiries and release checks

The short inquiry precedes signed intake. Public requests never create clinical records or confirm appointments. For a test deployment use only a separate synthetic Supabase project. Vercel branch deployments return 503 until `OFFICE_SYNTHETIC_PREVIEW=true` is explicitly set. Do not expose production environment settings to previews.

1. Confirm the authoritative store, migration history and a tested restore. In a fresh isolated database, apply migrations in timestamp order. Run `tests/lead-permissions.sql` only against that empty test database before creating other fixtures. It uses rollback and asserts counts. Run the existing local-only integration suite after the Supabase services are healthy.
2. Enable `LEAD_INTAKE_ENABLED=true` only after checking the approved origin and the throttle at the hosting edge. The per-process throttle alone cannot cover a distributed deployment. Test a repeated key, a failed write, an unprivileged session, and the staff Requests queue. Public intake accepts only the exact www origin and JSON.
3. With an approved mail sink, configure SMTP or Resend, then `LEAD_NOTIFY_TO` and `LEAD_DELIVERY_ENABLED=true`. Use an authenticated sender. The first attempt follows persistence. Schedule `npx tsx scripts/process-lead-notices.ts` on a trusted server for retries. Each run takes up to 20 due jobs. Protect credentials and avoid logging request bodies. An interrupted send can be delivered before its acknowledgement, so check the provider log before replaying a job.
4. A staff member opens **Requests**, verifies the contact, records the status, and uses **Clients** or **Appointments** to continue. Selecting **scheduled** does not make a calendar reservation. A veterinarian can review **Preview unsigned PDF** before signing. Check the patient, dates and consent before issuing. A voided PDF or a hash mismatch requires review.
5. **Inventory** starts at the initial count by product and lot. Record adjustments with a reason. New staff-entered doses debit a tracked lot once per vaccination ID. Historical imports, corrections and voids need separate reconciliation. **Due soon** marks records for review at 30 and 7 days before, on the due date and 14 days after. Verify the clinician-approved date and communication permission before contacting the client. No automatic reminders are sent.
6. Before switching traffic, verify isolated email, archive permissions, appointments, exports and historical reconciliation. Keep Jotform available in parallel. For rollback disable lead intake and delivery, restore the prior app deployment and route new requests to the previous provider. Preserve the migration ledger, submissions, signed snapshots, audit events and pending jobs.

## Measuring website requests

On an iPhone, open the existing appointment, copy the Office address from Safari, then open Requests and find the matching inquiry. Verify the client and visit. Under **Link an existing appointment** paste the address and confirm the match. Use **Remove link only** to correct a mistake. One appointment can belong to one inquiry. Linking never changes the appointment.

The **Request outcomes** panel covers requests received over the last 90 days. It counts each once, preferring the client's answer over an allowlisted campaign source. Confirmed and completed are separate current states. Unlinked requests and canceled appointments do not count toward either total. Treat incomplete linkage as a measurement gap. Do not send these private figures or client details to advertising tools.

## Care reminder preferences

In **Clients**, open the client and choose **Care reminders**. Record the method only after the client explicitly permits reminders to that address or number. A contact preference, signed treatment form or previous visit does not confer permission. Choose **No reminders** immediately on opt-out. Changing the permitted contact address or number clears the prior permission. An opt-out persists across contact changes.

**Due soon** shows contact shortcuts only for current review tasks with permission, between 9 am and 6 pm New York time. This provisional internal window is independent of clinic hours. Recheck the permission, vaccination dates and any earlier outreach before contacting the owner. A rescheduled appointment clears its old confirmation and reminder flags. The controls do not send messages automatically. Keep delivery workers disabled pending provider, consent and clinician review.
