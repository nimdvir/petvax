# PetVax NYC release report

**Live December 24, 2026 in New York** (December 25 UTC). [GitHub Pages run 51724782006](https://github.com/nimdvir/petvax/actions/runs/51724782006) passed for [2f95809](https://github.com/nimdvir/petvax/commit/2f9580925d8425c6ea104d6fb69d3ec110021c77). All 22 canonical pages and 76 other public files returned HTTP 200, matched the tested build byte for byte and had no conflicting X-Robots-Tag.

## Baseline and implementation

The 20 canonical pages on the previous site matched a local `legacy` build of `b8c018d`. Pages publishes only `_site`. Root HTML and discovery files differ from the generated site. A public search still surfaced an older title and clinical copy. Only property owners can confirm index coverage. GitHub headers indicated Pages and Fastly. No evidence of Cloudflare interposition was seen. Account-level CDN settings were unavailable.

| Change on `codex/manhattan-discovery` | Files and outcome |
|---|---|
| `29828a8` | `website/business.py`, `build.py`, `indexnow.py` centralize pricing, eligibility, documentation, identity, schema, canonical discovery files and a separate public IndexNow key. |
| `41f6853` | `website/build.py`, `content.py`, `book.html`, `site.css`, `site.js`, `comparison.py`, `comparison.css`, `test_comparison.py` implement the chart, service and records guidance, upfront pricing, SMS and keyboard controls, campaign attribution and disabled referral option. Existing photographs, illustrations, rotating pets and motion controls remain. The initial loading overlay was removed. |
| `1765563` | `website/check.py` and `website/browser-check.cjs` verify the output, interaction behavior and provider integration without live submissions. |
| `cb28d33` | `.github/workflows/static.yml` checks the three builds before a main-only production release. A daily expiry check redeploys only when a stale comparison needs removal. |
| `2f95809` | `README.md`, [growth operations](growth.md), [professional review](ny-review.md) and [screenshots](screens/) document testing, controls and ownership. |

**New routes** include [adult boosters](https://www.petvax.org/guides/adult-boosters/) and [neighborhood partnerships](https://www.petvax.org/partners/). All 20 previous routes remain, including [home](https://www.petvax.org/), [pricing](https://www.petvax.org/pricing/), [booking](https://www.petvax.org/book.html), [FAQs](https://www.petvax.org/faq/), [service area](https://www.petvax.org/service-area/), [about](https://www.petvax.org/about/) and [records](https://www.petvax.org/vaccination-certificates/). The [sitemap](https://www.petvax.org/sitemap.xml) is the complete list. Vaccine-specific questions live in existing dog, cat and preparation guides. Unreviewed dosing schedules and unsupported service promises were removed. Microchip pricing remains by confirmation.

## Published comparison

Checked December 24 in New York. A PetVax visit is $75 for one eligible pet, including the house call, assessment and one vaccine. Each additional vaccine is $75. No automatic discounts.

- [Visiting Vet NYC](https://www.visitingvetnyc.com/faq.html) lists $220 for the house call and annual vaccination exam, plus vaccines.
- [Village House Call Vet](https://www.villagehousecallvet.com/faq-s/) lists a $300 standard exam plus vaccines from $48, before travel. Other exam types differ.
- The chart calculates 66% and 78% relative to those specific starting amounts. Services differ. A separate clinic FAQ links Vetco [Upper West Side](https://stores.petco.com/ny/new-york/vaccinations-newyork-ny-1750.html) at $43 and [Turtle Bay](https://stores.petco.com/ny/new-york/vaccinations-newyork-ny-3746.html) at $45 for the rabies vaccine alone.

Recheck all four before January 24, 2027 UTC. The chart expires after 31 days in both browser and build. A human must reverify prices to renew them. Monitor scheduled Actions, which GitHub can delay or suspend.

## Measurements and checks

| Mobile homepage lab metric | Before | After |
|---|---:|---:|
| Performance | 97 | 96 |
| Accessibility | 100 | 100 |
| SEO | 100 | 100 |
| Largest contentful paint | 0.76 s | 1.02 s |
| Total blocking time | 183 ms | 236 ms |
| Cumulative layout shift | 0 | 0 |

Medians of three Lighthouse 13.9.1 mobile runs per local production build, Chromium 156, same machine, GTM and remote Cloudinary animation blocked in both. Performance decreased one point and remained above target. The header link's accessible name mismatch was corrected. These figures exclude live network and third-party costs. No real-user INP, Core Web Vitals or ranking changes have been measured. Check field data in Search Console when available.

| Screenshots, reduced motion | Before | After |
|---|---|---|
| Phone 390 × 844 | [Home](screens/before-phone.png) · [Booking](screens/before-phone-booking.png) | [Home](screens/after-phone.png) · [Booking](screens/after-phone-booking.png) · [Chart](screens/after-phone-prices.png) |
| Desktop 1440 × 950 | [Home](screens/before-desktop.png) | [Home](screens/after-desktop.png) · [Chart](screens/after-desktop-prices.png) |

- Static checks passed 822 local references in each of legacy, Office and preview. Three chart tests passed. Playwright 1.66.1 passed in Chromium and WebKit with iPhone SE, iPhone 13, iPad Mini and desktop layouts, plus Pixel 7 on Chromium. Tests covered navigation, Escape, motion, exact SMS URI, consent, form validation and mocked success, failure and duplicate responses. No browser errors in the isolated tests. No texts or real submissions. Native SMS app handoff and physical devices remain untested.
- At 320 px all 22 routes fit. axe-core 4.14.1 reported zero violations for WCAG 2.0–2.2 A/AA rule tags. Automated checks do not establish full conformance.
- [Robots](https://www.petvax.org/robots.txt) allows search and retrieval. Googlebot, bingbot, Applebot, OAI-SearchBot, Claude-SearchBot, Claude-User and PerplexityBot user-agent checks all returned server HTML with an H1. Actual crawler networks were not tested. GPTBot, ClaudeBot and Google-Extended remain disallowed. Office's separate public robots policy disallows all. Previews block crawling and use noindex. All four confirmation URLs remain noindex and outside the sitemap.
- HTTP, apex and the GitHub Pages URL redirected to HTTPS www. Slashless pricing redirected correctly. `/index.html` returns the same content and declares `/` canonical. Draft and public-host Office paths returned 404. [llms.txt](https://www.petvax.org/llms.txt) and [public JSON](https://www.petvax.org/api/public/business-info.json) matched. IndexNow received 22 URLs and returned **202**, pending validation. No indexing or AI citation guarantee.
- All 22 JSON-LD graphs parsed. Checks against the [Schema.org vocabulary](https://schema.org/version/latest/schemaorg-current-https.jsonld) passed for 13 types, property domains and typed child ranges. Tests compare visible FAQs and offer data. Hosted [Schema.org Validator](https://validator.schema.org/) returned 429. [Google Rich Results Test](https://search.google.com/test/rich-results) requested sign-in on the FAQ test. Rerun both with the homepage, FAQ, pricing and a service URL. No external validation pass or rich result is claimed.

## Activation and ownership

**Operational.** Booking continues through FormSubmit with confirmation required. The Office backend, database, authentication and customer records were untouched. GTM-NHCC2BZN and its existing G-C8PXRSP80T destination are preserved on eligible marketing pages. No third-party tags on intake, confirmations or preview. Unknown URL parameters suppress the tag. The privacy page offers measurement choices. Additional events require consent and respect Global Privacy Control.

**Prepared, inactive or limited.** A valid form or redirect cannot establish a successful FormSubmit booking. The Office-only success event requires a successful response with `ok` and `created`. Intake events currently stay in the local data layer. No GA4 delivery, revenue or appointment completion is claimed. The referral page, FAQ, optional code and sharing controls remain off. No automatic credit path exists. Neutral post-visit review outreach is a manual workflow pending a verified review link, permissions and authorized staff. No reviews were invented or requested.

**Account access.** Follow [growth operations](growth.md) for Google Search Console, Bing, GTM, GA4, directories, profile privacy and Nextdoor. The Maps redirect contained an address and the destination rate-limited access. Confirm privacy, current name, category, hours and review count before publication. No directory edits, paid promotions, partnerships or external messages were made.

**Owner and professional review.** The requested name Michael Christian Anderson, LVT, VTS was retained. NYSED search during maintenance was inconclusive. Confirm spelling, registration, specialty, professional arrangements, clinical guidance, microchipping and authorization of records privately. Rabies is informational only. The proposed referral credit raises a professional conduct issue. Obtain documented legal clearance and owner approval before reconsidering it. See [New York review](ny-review.md).

**Monthly.** A read-only visibility audit was scheduled for the 15th, New York time. Use the [seven-platform checklist and log](growth.md) to record missing access, compare observed citations and track changes. Review all public facts and accessibility quarterly.

## Rollback

Create a branch from current `main`. Revert the site and workflow while keeping the reports with `git revert --no-commit cb28d33 1765563 41f6853 29828a8`. Resolve any later conflicts without dropping unrelated work. Run `PETVAX_BOOKING=legacy python3 website/build.py`. Compare the output against the same build of `b8c018d` in a separate clean worktree using `diff -rq`. Review the diff, commit, then merge through main and monitor the Pages run. Confirm the original 20 routes, pricing, form action, robots and confirmation noindex. Review the separate monthly task if retiring the site. No Office rollback is needed.

**Rollback rehearsal.** The isolated revert reproduced the previous 20-route deployment byte for byte. Its old checker expects a decorative divider on the single-section service area page, which the original generator omits. With just that check scoped to pages with a divider during the rehearsal, all three old modes passed. The new release passes its unmodified checks. No production rollback was performed.
