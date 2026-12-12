# PetVax

The public site is generated from `website/` with Python 3.10+ and the standard library. The separate Next.js app in [office/](office/README.md) handles authenticated staff work.

## Local review

From the repository root, run the following commands.

```sh
python3 website/check.py
python3 -m http.server 3000 --directory _site --bind 127.0.0.1
```

The checker builds the three booking variants, validates generated HTML, links, metadata, sitemap and isolation, and leaves a non-sending preview. Serve only `_site`. The root also contains historical pages, original assets and Office code. Keep those out of the public artifact. Use the root URL with absolute paths, not a repository subpath.

- `website/build.py` builds routes and schema. The root `index.html` supplies the preserved Google Tag Manager snippet. Each indexable release page loads that container once. Local preview omits analytics.
- `website/content.py`, `book.html`, `site.css` and `site.js` in that folder hold page copy, form, layout and interactions. The Office breed suggestions also power both public guides.
- `python3 website/breeds.py` requests grouped NYC license records only. Review the extract cutoff, totals, retained unknowns and geography before committing any refreshed summary.
- `PETVAX_BOOKING=preview` is the default. `legacy` uses the existing FormSubmit provider. `office` requires the Office endpoint at the configured origin. Only select a sending mode for an authorized destination. The Pages workflow builds the legacy mode on pushes to main. Do not merge until hosting, content and release checks are signed off.

## Rollback

Rebuild the last approved public commit independently of Office. Switch back to the previous booking provider if the new endpoint is unavailable. Keep outstanding requests and reconcile by request ID. Never replay email jobs before checking delivery state. Do not drop Office tables or reset a live database during rollback.

## Discovery and measurement

The static output includes a versioned, read-only public summary at /api/public/business-info.json. Reconfirm the public facts before changing the verification date. The proposed robots file allows general search crawling and excludes three training agents pending an owner decision. Crawler preferences do not protect sensitive records.

The website forwards an approved campaign source to the booking link. After the approved consent manager sets window.petvaxAnalyticsConsent to true, the data layer can receive phone_click, sms_click and appointment_request for link activations. Only a newly saved Office request emits request_submitted. Revoke the flag on withdrawal. Global Privacy Control suppresses these custom events. Review the GTM container separately before release, including built-in measurements and URL collection. No conversion event is inferred from a confirmation page.
