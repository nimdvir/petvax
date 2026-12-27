# PetVax NYC

[Production site](https://www.petvax.org/) · [Release report](docs/implementation.md) · [Operations](docs/growth.md) · [Professional review](docs/ny-review.md)

GitHub Pages deploys only `_site` via [the existing workflow](.github/workflows/static.yml) on `main`. Edit `website/`. Root HTML, sitemap, robots and llms files are historical inputs, not deployed pages. The generator still takes the tag snippet from root `index.html`, the confirmation URL names from root HTML, and copies the custom domain and selected assets. Office is a separate deployment.

Use Python 3.11+ and Node 22+. Tests and local builds require no credentials.

```sh
python3 website/test_comparison.py
python3 website/check.py
node --input-type=module --check < website/site.js
# check.py leaves the non-sending noindex preview in _site
python3 -m http.server 4174 --bind 127.0.0.1 --directory _site
```

With Playwright installed, `node website/browser-check.cjs` and `PLAYWRIGHT_BROWSER=webkit node website/browser-check.cjs` build isolated copies and intercept external requests. Never send test appointments to the production provider.

`PETVAX_BOOKING=legacy python3 website/build.py` builds production with FormSubmit. `office` is an alternate integration, never the default. Preserve GTM-NHCC2BZN and its GA4 destination. Keep third-party tags out of intake, confirmations and previews. Only use event names for interaction measurements, which are on by default and stop for Off or Global Privacy Control. Never send form values to analytics.

Update facts in `website/business.py`, fees and verification dates in `website/comparison.py` and meaningful route dates in `website/build.py`. Reverify before changing published figures. No review URL, fee incentive or new clinical claims without the checks in the operations guide.
