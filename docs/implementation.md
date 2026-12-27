# PetVax NYC release report

## Current release • December 26, 2026 (New York)

Checks ran December 27 UTC. [PR 7](https://github.com/nimdvir/petvax/pull/7) merged as [6e460a4](https://github.com/nimdvir/petvax/commit/6e460a43abcd4f3b64e3759bef20588f59f6a646) and deployed in [Pages run 52050058015](https://github.com/nimdvir/petvax/actions/runs/52050058015). The crawler policy commit [9b0dcd5](https://github.com/nimdvir/petvax/commit/9b0dcd5f95960fff14adf54d290a74965beeb893) and its [run 51726534022](https://github.com/nimdvir/petvax/actions/runs/51726534022) were confirmed successful, and the policy is intact.

| File | Change |
|---|---|
| `website/business.py` | Surname **Andersen**. One identity statement used in Organization `disambiguatingDescription` and llms.txt. International phone format in llms.txt. Facts dated December 26. |
| `website/content.py` | Clearer titles for pricing, service area and microchipping. FAQ answers for dog vaccination cost, mobile service and anxious pets. |
| `website/comparison.py`, `test_comparison.py` | Four sources rechecked, fees unchanged. Adult-visit label, $225 puppy and kitten starting fee, scope differences and a statement that PetVax is not always the lowest-cost choice. |
| `website/build.py` | FAQ and booking titles, `404.html` with noindex, sitemap dates for seven edited routes. |
| `website/check.py` | Fails the build if the former surname spelling appears in any public file. Checks the identity statement and 404 page. |
| `docs/` | This report, UTM conventions and the professional review entry. |

**Follow-up releases.** [PR 8](https://github.com/nimdvir/petvax/pull/8) recorded these results in [run 52050571258](https://github.com/nimdvir/petvax/actions/runs/52050571258). [PR 9](https://github.com/nimdvir/petvax/pull/9) made interaction events the default in [run 52050889396](https://github.com/nimdvir/petvax/actions/runs/52050889396). All 98 public files matched the build after each. IndexNow then received the eight pages dated December 26 once and returned HTTP 200, which confirms receipt only.

### 1. Implemented and independently verified

**Production files.** All 98 public files returned HTTP 200 and matched the build byte for byte with unique query strings and no-cache headers. 88 were CDN misses. None carried X-Robots-Tag or the former spelling. HTTP, apex and slashless URLs redirect with 301 to the canonical address.

| Resource | HTTP and type |
|---|---|
| [robots.txt](https://www.petvax.org/robots.txt) | 200 text/plain |
| [llms.txt](https://www.petvax.org/llms.txt) | 200 text/plain |
| [sitemap.xml](https://www.petvax.org/sitemap.xml) | 200 application/xml, 22 URLs |
| [business-info.json](https://www.petvax.org/api/public/business-info.json) | 200 application/json |

Exact live robots.txt

```text
User-agent: *
Disallow: /office/
Allow: /

Sitemap: https://www.petvax.org/sitemap.xml
```

**Crawlers.** The 13 named crawlers received the exact public content on home, pricing, about, robots.txt and llms.txt, 65 of 65 requests. These are user-agent simulations from one network. They cannot prove how a firewall treats real crawler addresses.

**Office protection.** `https://www.petvax.org/office/` and paths below it return 404 with meta `noindex,nofollow`. Nothing private is hosted there. GitHub Pages cannot send custom headers, so there is no X-Robots-Tag. On `office.petvax.org`, the root and `/leads` redirect to sign-in with 307, the sign-in page has meta `noindex, nofollow` and robots.txt disallows everything. Office was not changed.

**Structured data.** The hosted [Schema.org validator](https://validator.schema.org/) fetched all 22 live pages, including FAQPage, with 0 errors and 0 warnings. PetVax stays typed as `Organization`. `VeterinaryCare` would imply a veterinary practice, and `LocalBusiness` describes a physical location that is not published. No ratings, hours or address are marked up.

**Interface.** 22 pages plus the 404 page at 320 and 1440 px on production showed no horizontal overflow, console errors or axe-core WCAG 2.0–2.2 A/AA violations, with one H1 each. Tag requests were stubbed in that run. The Chromium interaction suite passed for sticky header, menu, SMS links, reduced motion, form validation and mocked responses across five device profiles. No physical device or WebKit run this time.

**Live mobile Lighthouse 13.9.1**, from one cloud machine with GTM loaded and analytics collection requests blocked

| Page | Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS |
|---|---:|---:|---:|---:|---:|---:|---:|
| Home, median of 3 | 89 | 100 | 100 | 100 | 1.1 s | 450 ms | 0 |
| Pricing, one run | 85 | 100 | 100 | 100 | 1.1 s | 580 ms | 0 |
| Booking, one run | 100 | 100 | 100 | 100 | 0.9 s | 0 ms | 0 |

Booking has no Google tags and no blocking time, which points to the tag scripts as the main cost elsewhere. These are lab figures, not comparable with the local runs below that excluded GTM. PageSpeed Insights returned HTTP 429, so there is no field data.

**Analytics behavior.** The live site and live GTM container ran in a browser with collection requests captured and stopped before reaching Google.

| Event | Website emits it | Reaches GA4 |
|---|---|---|
| `page_view` | Google tag | Yes, G-C8PXRSP80T |
| `sms_click` | Yes, by default | No GTM trigger. SMS clicks do fire a Google Ads conversion. |
| `booking_click`, `pricing_view`, `competitor_comparison_view` | Yes, by default | No GTM trigger |
| `booking_form_start` | Yes, by default | No. The booking page intentionally loads no Google tags. |
| `booking_request_submitted` | Not in production | No. FormSubmit is a cross-origin form handler and gives the page no verifiable receipt. |
| `referral_share`, `review_link_click` | Inactive | No. Referral credit is off and no review link is verified. |

The owner approved measuring these events by default on December 26, 2026, replacing the earlier opt-in. Off and Global Privacy Control suppress every tag and event. Remembering campaign labels across pages still needs a choice on the [privacy page](https://www.petvax.org/privacy/). No name, phone number, email or form value appeared in captured requests. Ads conversion requests carried an empty user-data marker (`em=tv.1`), so review the enhanced conversions setting. The booking form is on the PetVax page, not in an embedded widget. The confirmation page loads no tags, so visits to it are not counted as bookings.

**Unchanged by design.** $75 visit, $75 additional vaccine, no automatic discounts, disabled referral credit, tag IDs, artwork, booking flow and 31-day comparison expiry.

### 2. Implemented but awaiting deployment

**GTM Preview.** The tag guard rejects unknown URL parameters, which also rejected the `gtm_debug` value Tag Assistant adds. A failing test reproduced this. The guard now accepts `gtm_debug` only as a 13-digit timestamp. Any other value or extra parameter, Off and Global Privacy Control still block the tag. Until this is deployed, turn off “Include debug signal in the URL” in Preview. The Tag Assistant connection itself has not been tested.

### 3. Requires authenticated account access

- GTM. Add Custom Event triggers and GA4 event tags for the names above, then confirm in Preview and DebugView. Neither was available in this session.
- GA4 and Google Ads. Review automatic form detection and enhanced conversions.
- [Google Rich Results Test](https://search.google.com/test/rich-results) stopped at “Log in and try again.” No Google result is claimed. FAQ rich results are unlikely for this type of site in any case.
- Search Console, Bing, Google Business Profile and directory corrections. See [owner checks](growth.md#owner-checks-after-release). Update the surname there too.

### 4. Requires owner approval

- Microchipping availability, price and any visit fee.
- Address suppression, public business category, hours and review link.
- Any referral credit, after the legal review below.
- Adding an X-Robots-Tag header to `office.petvax.org`. It is optional hardening in a separate application.

### 5. Requires professional or legal verification

- LVT registration under **Andersen** and the VTS specialty and issuing academy. The owner confirmed the spelling, not documents.
- Supervising veterinarian, medical orders, vaccine administration authority and microchip insertion.
- Rabies vaccination supervision and who signs certificates.
- Registered legal business name. The site publishes none.
- The $10 referral credit and comparison advertising rules. See [New York review](ny-review.md).

### Rollback for this release

On a branch from current main, run `git revert -m 1 6e460a4`, then the checks in the README. This restores the former surname spelling, so prefer a targeted fix.

## Previous release • December 25, 2026

**Implemented and independently verified.** The owner-approved public crawler policy at [9b0dcd5](https://github.com/nimdvir/petvax/commit/9b0dcd5f95960fff14adf54d290a74965beeb893) passed [Pages run 51726534022](https://github.com/nimdvir/petvax/actions/runs/51726534022). The release from `codex/petvax-final-discovery` was fast-forwarded into main. [Pages run 51728641583](https://github.com/nimdvir/petvax/actions/runs/51728641583) succeeded at [2b50ecc](https://github.com/nimdvir/petvax/commit/2b50ecce5dd1f0344ac89d7b5f9f2c80912fdf1b). No public code awaits deployment.

- `caead73` updated `website/business.py`, `build.py`, `content.py`, `site.css` and `site.js`. The existing [partners page](https://www.petvax.org/partners/) now has five audience-specific messages and trackable links. The dog, cat, puppy, neighborhood, pricing and FAQ pages provide clearer answers and service links. Public JSON, llms.txt and service markup reflect the displayed identity and service descriptions.
- `2b50ecc` updated `website/check.py`, `browser-check.cjs` and `.github/workflows/static.yml` and added `website/test_measurement.cjs`. The release job checks static output and measurement behavior without browser automation. These changes preserve the $75 visit, $75 additional vaccine, original FormSubmit flow, no mandatory ZIP and disabled referral flag.
- This report and [growth operations](growth.md) contain the results, access steps, directory audit, approved-source link formats, reminder controls and query log. Earlier screenshots and benchmarks below describe the previous release.

### Production verification

Fresh GET requests used unique query values and no-cache headers. The CDN reported MISS and age zero for the first retrieval of each of the following resources. A separate byte comparison used the production build. The original local check had the alternate Office build selected. Rebuilding with `PETVAX_BOOKING=legacy` resolved that comparison discrepancy. No Office change was made.

| Resource | HTTP | Result |
|---|---|---|
| [robots.txt](https://www.petvax.org/robots.txt) | 200 text/plain | Exact approved policy below |
| [llms.txt](https://www.petvax.org/llms.txt) | 200 text/plain | UTF-8, 2,504 bytes, contact, scope, pricing, eligibility, authorization, records, display name and service links |
| [Sitemap](https://www.petvax.org/sitemap.xml) | 200 application/xml | 22 unique HTTPS canonical pages |
| [Business JSON](https://www.petvax.org/api/public/business-info.json) | 200 application/json | Valid JSON, matches the build |
| IndexNow key | 200 text/plain | Exact public ownership marker |
| Canonical HTML | 22 of 22 HTTP 200 | Build parity, server H1, matching canonical, no noindex or X-Robots-Tag conflict |
| Versioned CSS and JS | 200 each | Exact production bytes |

```text
User-agent: *
Disallow: /office/
Allow: /

Sitemap: https://www.petvax.org/sitemap.xml
```

Googlebot, bingbot, Applebot, Applebot-Extended, GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-SearchBot, Claude-User, Google-Extended, PerplexityBot and Perplexity-User each received identical live homepage HTML with HTTP 200. All 13 pass the policy checks on every sitemap route and are denied on `/office/`. These are user-agent simulations. Actual crawler IPs and firewall rules cannot be verified from this client. No conflicting CDN directives were observed. The Office host still disallows crawling. Access controls remain separate and unchanged.

**Live network.** Median time to first byte and full HTML response were both 289 ms across 22 cache misses from one cloud location, versus 282 ms in the pre-release sample. Home took 308 ms in the later sample. No rendering or third-party execution was timed. These HTTP samples do not measure field Web Vitals.

**Non-browser tests.** All three static builds passed 829 local references each. Three comparison tests passed. Node simulations passed for legacy and Office with synthetic inputs, including SMS and booking clicks, pricing and comparison visibility, multi-page attribution, opt-out, rejection of unknown campaign parameters, form start and Office rejection, duplicates and new success. GTM still identifies G-C8PXRSP80T and contains a confirmation rule. The public script provided no evidence of custom event mappings. FormSubmit receipt and GA4 delivery remain unverified. No real appointment requests, payments, texts or customer notifications were generated. Referral and review actions stay inactive.

All 22 JSON-LD graphs passed local Schema.org term, domain and typed-child range checks, plus visible FAQ and pricing checks. The public [validator](https://validator.schema.org/) returned HTTP 429 on pricing. The previous Google Rich Results Test required sign-in. No current Google validator pass, zero-warning claim, new browser test, Lighthouse rerun or physical-device check is available. The owner requested non-browser checks only. Mobile menu, overflow, screen reader experience, copy buttons and browser console need a future authorized interactive check.

### Discovery and remaining decisions

- **IndexNow.** Nine materially changed pages submitted once after live verification, HTTP 200. These were home, pricing, dog, cat, puppy, Hell’s Kitchen, partners, FAQ and privacy. This acknowledges receipt only. Google does not use IndexNow.
- **Requires authenticated access.** Google property ownership, sitemap read, selected canonicals, index coverage, AI inclusion, manual actions, Bing indexing and citations, analytics events and profile settings remain unconfirmed. Use the [owner checklist](growth.md#owner-checks-after-release). No DNS, listing, GA4 or GTM edits were made. Prioritize address privacy. No address was added to the site.
- **Discovery sample.** Four of ten web queries returned the older homepage title. All seven direct AI products remained unmeasured. See [monthly audit](growth.md#monthly-review--15th-of-the-month). One active monthly task was confirmed for the 15th in New York. No duplicate was created.
- **Requires owner or professional review.** The surname spelling was an open question at this release and is now resolved as Andersen. No independent credential match, veterinary supervision or authorization is asserted. Confirm product availability, microchip and visit fees, hours, address suppression, category and review link. Do not enable credits, campaigns or renewals without the applicable approvals. See [clinical and legal checks](ny-review.md).

## Previous release • December 24, 2026

**Initial deployment in New York** (December 25 UTC). [GitHub Pages run 51724782006](https://github.com/nimdvir/petvax/actions/runs/51724782006) passed for [2f95809](https://github.com/nimdvir/petvax/commit/2f9580925d8425c6ea104d6fb69d3ec110021c77). All 22 canonical pages and 76 other public files returned HTTP 200, matched the tested build byte for byte and had no conflicting X-Robots-Tag.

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

Rechecked December 26 in New York. A PetVax visit is $75 for one eligible pet, including the house call, assessment and one vaccine. Each additional vaccine is $75. No automatic discounts.

- [Visiting Vet NYC](https://www.visitingvetnyc.com/faq.html) lists $220 for the house call and annual vaccination exam, plus vaccines.
- [Village House Call Vet](https://www.villagehousecallvet.com/faq-s/) lists a $300 standard exam plus vaccines from $48 to $95, before travel. This is the adult-visit benchmark. Puppy and kitten wellness visits start at $225 before vaccines and travel.
- The chart calculates 66% and 78% relative to those specific starting amounts. Services differ. A separate clinic FAQ links Vetco [Upper West Side](https://stores.petco.com/ny/new-york/vaccinations-newyork-ny-1750.html) at $43 and [Turtle Bay](https://stores.petco.com/ny/new-york/vaccinations-newyork-ny-3746.html) at $45 for the rabies vaccine alone.

Recheck all four before January 26, 2027 UTC. The chart expires after 31 days in both browser and build. A human must reverify prices to renew them. Monitor scheduled Actions, which GitHub can delay or suspend.

## Historical mobile measurements and checks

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
- [Robots](https://www.petvax.org/robots.txt) allows search and retrieval. Googlebot, bingbot, Applebot, OAI-SearchBot, Claude-SearchBot, Claude-User and PerplexityBot user-agent checks all returned server HTML with an H1. Actual crawler networks were not tested. The original opt-outs were superseded by the approved policy above. Office's separate public robots policy disallows all. Previews block crawling and use noindex. All four confirmation URLs remain noindex and outside the sitemap.
- HTTP, apex and the GitHub Pages URL redirected to HTTPS www. Slashless pricing redirected correctly. `/index.html` returns the same content and declares `/` canonical. Draft and public-host Office paths returned 404. [llms.txt](https://www.petvax.org/llms.txt) and [public JSON](https://www.petvax.org/api/public/business-info.json) matched. IndexNow received 22 URLs and returned **202**, pending validation. No indexing or AI citation guarantee.
- All 22 JSON-LD graphs parsed. Checks against the [Schema.org vocabulary](https://schema.org/version/latest/schemaorg-current-https.jsonld) passed for 13 types, property domains and typed child ranges. Tests compare visible FAQs and offer data. Hosted [Schema.org Validator](https://validator.schema.org/) returned 429. [Google Rich Results Test](https://search.google.com/test/rich-results) requested sign-in on the FAQ test. Rerun both with the homepage, FAQ, pricing and a service URL. No external validation pass or rich result is claimed.

## Activation and ownership

**Operational.** Booking continues through FormSubmit with confirmation required. The Office backend, database, authentication and customer records were untouched. GTM-NHCC2BZN and its existing G-C8PXRSP80T destination are preserved on eligible marketing pages. No third-party tags on intake, confirmations or preview. Unknown URL parameters suppress the tag. The privacy page offers measurement choices. Additional events require consent and respect Global Privacy Control.

**Prepared, inactive or limited.** A valid form or redirect cannot establish a successful FormSubmit booking. The Office-only success event requires a successful response with `ok` and `created`. Intake events currently stay in the local data layer. No GA4 delivery, revenue or appointment completion is claimed. The referral page, FAQ, optional code and sharing controls remain off. No automatic credit path exists. Neutral post-visit review outreach is a manual workflow pending a verified review link, permissions and authorized staff. No reviews were invented or requested.

**Account access.** Follow [growth operations](growth.md) for Google Search Console, Bing, GTM, GA4, directories, profile privacy and Nextdoor. The Maps redirect contained an address and the destination rate-limited access. Confirm privacy, current name, category, hours and review count before publication. No directory edits, paid promotions, partnerships or external messages were made.

**Owner and professional review.** NYSED search during maintenance was inconclusive. Confirm registration, specialty, professional arrangements, clinical guidance, microchipping and authorization of records privately. Rabies is informational only. The proposed referral credit raises a professional conduct issue. Obtain documented legal clearance and owner approval before reconsidering it. See [New York review](ny-review.md).

**Monthly.** A read-only visibility audit was scheduled for the 15th, New York time. Use the [seven-platform checklist and log](growth.md) to record missing access, compare observed citations and track changes. Review all public facts and accessibility quarterly.

## Rollback

On a branch from current main, use `git revert --no-commit 2b50ecc caead73` to undo only the final implementation. Keep `9b0dcd5` and all unrelated changes. Run `python3 website/check.py` then `PETVAX_BOOKING=legacy python3 website/build.py`. Compare with a clean production build from `9b0dcd5`. Verify all 22 URLs, current crawler policy, pricing, disabled credits, form action and confirmation exclusions. Obtain approval before pushing, merging or deploying a rollback. Monitor Pages and verify live files again. No Office rollback is needed.

**Historical rehearsal for the initial release only.** The isolated revert reproduced the previous 20-route deployment byte for byte. Its old checker expects a decorative divider on the single-section service area page, which the original generator omits. With just that check scoped to pages with a divider during the rehearsal, all three old modes passed. The new release passes its unmodified checks. No production rollback was performed.
