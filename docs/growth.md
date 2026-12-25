# PetVax NYC discovery and local operations

Public checks on December 24, 2026 in New York. Account changes, review invitations and outreach below remain pending. Keep account exports, business proofs and client records out of Git.

## First week • owner and profile manager

**Address privacy comes first.** The supplied Maps link redirected to an older, longer name and included a street address. Google returned HTTP 429 on the destination. The current category, hours, review count and public display remain unverified. Search snippets for Pet Insurance Review and PawPrice also showed an address. PawPrice described a microchip price including a visit and listed specific vaccines. Never copy these details as verified facts.

- [ ] Open the existing Google Business Profile as its manager. Under **Edit profile → Location**, turn off address display if customers do not visit. Add only the neighborhoods actually served around Hell’s Kitchen. Check Maps and Search signed out, including on mobile. Obtain a fresh share link free of private details before linking publicly.
- [ ] Under **Business information**, match the real-world brand, verify legal structure and qualifications, and choose the most specific accurate category available. Do not assume “Veterinarian.” Confirm the schedule. [Google’s guidance](https://support.google.com/business/answer/3038177) advises omitting hours for appointment-only businesses. Otherwise supply verified customer hours and holiday exceptions.
- [ ] Set (347) 644-0551, text preferred, [website](https://www.petvax.org/?utm_source=gbp&utm_medium=organic&utm_campaign=local) and [booking](https://www.petvax.org/book.html?utm_source=gbp&utm_medium=organic&utm_campaign=local). Under **Edit services**, list eligible at-home dog and cat vaccinations, $75 for the visit, pre-vaccination assessment and one vaccine for one pet, $75 per additional vaccine. List microchipping separately and confirm fees before quoting. State that appointments require confirmation.
- [ ] Add permissioned photographs stripped of location metadata and identifying details. Answer actual customer questions as the business where supported. Post an approved service update linking to pricing. Recheck the public result, including review count and date, before using it internally.
- [ ] Correct existing **PawPrice** (“Request a change”) and **Pet Insurance Review** entries, including address removal, service scope, hours and pricing. Review **Yelp**, **Bing Places**, **Apple Maps** via [Apple Business, formerly Business Connect](https://support.apple.com/guide/apple-business-connect/welcome/web), and eligible pet-care or veterinary directories. Claim existing listings first. Skip any listing requiring a public storefront or unsupported credentials. Confirm [Instagram](https://www.instagram.com/petvaxnyc/) ownership and synchronize the bio, contact and booking link. The public profile title identifies the vaccination service.
- [ ] Complete the pending **Nextdoor** account under business settings → Verify. Per [US verification instructions](https://nextdoorcrm.my.site.com/s/article/Verify-your-business?language=en_US), use current, complete, legible PetVax proof such as a government business license, tax registration, IRS EIN letter or articles of organization. If trading under another name, include the official assumed-name filing too. Check name and applicable address against the account. Upload privately through the official form and redact unrelated sensitive numbers. Never fabricate a document or substitute another company’s proof.

## After a completed appointment • authorized staff only

1. After correcting the profile, copy and test Google's [Read reviews → Get more reviews](https://support.google.com/business/answer/16816815) link. Use a signed-out check and stop before posting. Keep requests disabled until the link and messaging permissions are verified.
2. Daily, review completed visits from the previous 24 hours inside the existing authorized system. Exclude cancellations, requests, duplicates and opted-out or unconsented contacts. Apply the same rule regardless of sentiment. Send once via the approved channel and record the send time in the existing record.
3. Suggested text for the saved reply, after replacing the placeholder

   > Thank you for choosing PetVax NYC! If you have a moment, you can share an honest review of your visit here [verified Google review link].

No requested score, incentives, referral conditions or scripted reviews. Avoid public replies confirming identities or clinical history. Use Apple ratings only where supported. Track 50 and 100 genuine reviews as internal milestones, without implying ranking effects.

## Search and measurement • existing property owners

A public web search for `site:petvax.org at home pet vaccinations` surfaced a legacy homepage title, “PetVax: Your Convenient At-Home Pet Vaccination Service,” with older clinical copy. This observation cannot establish current Google index coverage.

1. In [Search Console](https://search.google.com/search-console) use the verified domain or HTTPS www property. If absent, verify ownership via the provided DNS TXT record without replacing existing records. Submit [sitemap.xml](https://www.petvax.org/sitemap.xml) under **Sitemaps**. Review **Page indexing**, exclusions, security issues and crawl stats. Inspect changed canonical URLs, test live, compare selected canonicals and request indexing for priority pages after successful deployment.
2. Review **Settings → [Search generative AI](https://support.google.com/webmasters/answer/16908024)** including inherited settings for the public host. Check that inclusion in AI Overviews and AI Mode is desired and effective. Owner approved removing public AI crawler opt-outs on December 24, 2026. [Google-Extended](https://developers.google.com/crawling/docs/google-extended) controls certain training and grounding outside Search; it is now allowed on public marketing pages, along with GPTBot and ClaudeBot. Retain private Office and preview restrictions.
3. In [Bing Webmaster Tools](https://www.bing.com/webmasters), import the verified site from Search Console or verify via DNS. Submit the same sitemap, inspect URLs and use URL Submission for priority changes. For [IndexNow](https://www.indexnow.org/documentation), check the deployed public key file returns its exact key, then run `python3 website/indexnow.py --help` and use `--submit` only for changed live public URLs. Inspect the IndexNow tab for receipt. IndexNow is not supported by Google and submission does not guarantee indexing. Use Search Console separately.
4. In **GTM-NHCC2BZN**, verify the existing **G-C8PXRSP80T** stream in GA4 Admin → Data streams. The public container showed Google Ads rules for SMS, telephone and a confirmation path, without custom site event triggers. Review the confirmation rule to eliminate direct-load and reload false positives. Keep historical IDs. In a draft workspace, add consent-gated Custom Event triggers and a GA4 Event tag using only the approved event names emitted by `website/site.js`. Exclude legacy aliases from duplicate counting. Only map `booking_request_submitted` after provider-confirmed success. Count completed visits separately.
5. The public Google tag script includes automatic form and contact detection flags. These alone cannot verify account settings or prove transmission. In [Google tag settings](https://support.google.com/analytics/answer/12131703) disable **Allow user-provided data capabilities** and review **Manage automatic event detection**. Disable [GA4 user-provided data collection](https://support.google.com/analytics/answer/14077171), Ads enhanced conversions using customer data and enhanced measurement of forms, links and searches that could leak details.
6. Check the consent integration, including denial and Global Privacy Control. Send sanitized paths only, excluding raw URLs, referrers, contact details, field values, codes and medical data. Enable [GA4 redaction](https://support.google.com/analytics/answer/13544947) as backup. Use Tag Assistant, network inspection and DebugView with synthetic data and mocked responses. Verify one event per action and no sensitive payloads before publishing.

### Public crawler checks

Verify HTTP status, HTML, headers, robots rules and any CDN firewall logs on the public host only. User agent tests alone cannot prove crawler access from real networks. Retain existing Office protections.

| Purpose | Tokens and first-party guidance |
|---|---|
| Search | [Googlebot](https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers), [bingbot](https://www.bing.com/webmasters/help/which-crawlers-does-bing-use-8c184ec0), [Applebot](https://support.apple.com/en-us/119829), [PerplexityBot](https://docs.perplexity.ai/docs/resources/perplexity-crawlers) |
| Search and retrieval | [OAI-SearchBot](https://developers.openai.com/api/docs/bots), [Claude-SearchBot and Claude-User](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler) |
| AI training and grounding (public access allowed) | GPTBot, ClaudeBot, Google-Extended |

## Neighborhood outreach • draft only

Offer an optional [community resource](https://www.petvax.org/partners/?utm_source=partnership&utm_medium=referral&utm_campaign=local) to apartment managers and building newsletters. Offer visit preparation tips to walkers, sitters, groomers, pet stores and rescues. Ask boarding and daycare teams about documentation deadlines. Invite community groups and neighborhood editors to share useful material independently. Get authorization before sending. Track public mentions and aggregate traffic. Avoid paid links, commissions, exchanged reviews or implied endorsements. Groupon requires separate owner and professional approval.

Use fixed source values `gbp`, `apple`, `bing`, `yelp`, `nextdoor`, `instagram`, `partnership`, `referral` or approved `groupon` in external UTM links. Never encode individual or household identifiers.

## Monthly review • 15th of the month

- Compare the last 28 days to the previous 28 for indexed pages, organic clicks, impressions, CTR, [Google generative AI performance](https://support.google.com/webmasters/answer/16984139), Bing citations where available, profile activity, SMS clicks, booking starts and confirmed submissions. Track completed visits and revenue only in authorized aggregate reports. Mark unavailable measurements as unknown.
- Recheck public links, profile privacy, review totals, canonical URLs, sitemap and crawler access. Reopen each original provider source in `website/comparison.py`, including clinic alternatives. Record published components, exclusions, minimums and actual verification dates. Withdraw unverifiable comparisons and rebuild. Never infer or auto-renew prices.
- Run each query below in fresh sessions on **ChatGPT Search, Google AI Mode, Google AI Overviews, Gemini, Claude with web search, Perplexity and Microsoft Copilot**. Keep locale and device consistent. Record missing overviews and inaccessible platforms separately. Compare across repeated observations, never infer rankings from one answer.

```csv
date,platform,locale,device,query,available,appeared,cited_urls,competitors,price_correct,contact_correct,coverage_correct,correction_needed
```

1. Affordable at-home pet vaccines in Hell’s Kitchen
2. Mobile cat vaccination services in Manhattan
3. Where can I get my dog vaccinated at home in NYC?
4. How much does a pet vaccination house call cost in Manhattan?
5. Puppy vaccinations near Midtown West
6. At-home vaccinations for anxious dogs
7. Mobile pet microchipping in Manhattan
8. PetVax NYC pricing and reviews
9. PetVax NYC versus other mobile veterinary services
10. Affordable alternatives to taking my cat to a clinic

**Quarterly** reconfirm service availability, boundaries, hours, pricing, referral approvals, professional details and profiles. Have a qualified clinician review schedules, seasonal guidance and FAQs. Compare visible facts with schema, public JSON, llms.txt and sitemap. Recheck mobile speed, accessibility and booking with mocks. Change modification dates only for meaningful edits.

## Referral decision and manual controls

**Inactive.** No credits are issued by this site. The optional $10 plan needs a written determination of permissibility under New York professional rules, approved terms, and separate owner sign-off. See [New York review](ny-review.md). Leave `referral_enabled` false until all are documented. Do not add client names to links, codes, partner messages or analytics.

If approved, staff would assign a random, nonidentifying code through the existing authorized record system. Share it privately with the referrer. Use the optional field on the FormSubmit flow or verify privately if the field is unavailable. Keep normal pricing for the friend. Never tie this process to reviews.

1. Resolve both identities privately. Reject self-referrals, ambiguous matches and previously rewarded customers. Confirm a qualifying completed, paid visit with no void, refund or disallowed promotion.
2. Before granting anything, a designated staff member rechecks the existing record and logs the qualifying visit ID, status, approval and one future credit there. Stop if the record cannot prevent duplicate processing. Never keep an independent list of customers.
3. Apply a confirmed credit once to an eligible future visit, record redemption, and reconcile voids and refunds under approved terms. Do not stack offers. Never tell the referrer about someone else's appointment details.
4. Test issuance, duplicate and self-referral rejection, reversal, redemption and privacy with synthetic data in an approved nonproduction environment before any launch. Production checks deliberately assert that the unapproved campaign stays absent.
