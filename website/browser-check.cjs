// Optional: install Playwright locally, then node website/browser-check.cjs.
// Set PLAYWRIGHT_BROWSER=webkit for WebKit. No live services or host _site used.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { once } = require('node:events');
const { spawn, execFileSync } = require('node:child_process');
const playwright = require('playwright');

const engine = process.env.PLAYWRIGHT_BROWSER || 'chromium';
const root = path.dirname(__dirname);
const errors = [];

async function sandbox(browser, origin, device) {
  const page = await browser.newPage({...playwright.devices[device], serviceWorkers: 'block'});
  page.setDefaultTimeout(5000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  await page.context().route('**/*', route => {
    const req = route.request();
    if (req.method() !== 'GET') {
      errors.push('Unexpected network submission');
      return route.abort();
    }
    if (new URL(req.url()).origin === origin) return route.continue();
    // Stub even third-party images and analytics scripts locally.
    return route.fulfill({contentType: 'application/javascript', body: ''});
  });
  await page.addInitScript(() => {
    window.dataLayer = [];
    window.petvaxAnalyticsConsent = {yes: true, default: undefined}[sessionStorage.consent];
    if (!['yes', 'default'].includes(sessionStorage.consent)) window.petvaxAnalyticsConsent = false;
    Object.defineProperty(navigator, 'globalPrivacyControl', {value: sessionStorage.gpc === 'yes'});
    window.addEventListener('click', event => {
      if (event.target.closest('a')) event.preventDefault(); // includes external SMS handlers
    });
    window.addEventListener('submit', event => event.preventDefault());
    window.mockCalls = 0;
    const original = window.fetch;
    window.fetch = async (url, options) => {
      if (url !== 'https://office.petvax.org/api/public/leads') return original(url, options);
      window.mockCalls++;
      const {status, ok, created} = window.mock;
      return new Response(JSON.stringify({ok, created}), {status});
    };
  });
  return page;
}

async function fits(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), page.url());
  assert.doesNotMatch(await page.locator('body').innerText(), /\$10\b|Good Neighbors, Happy Pets/);
  assert.equal(await page.locator('form [name*="referr"], [name*="zip"][required]').count(), 0);
}

async function layout(page, origin, device) {
  await page.goto(origin);
  const phone = page.locator('.header-phone');
  assert.ok(await phone.isVisible());
  assert.equal(await phone.getAttribute('href'), 'sms:+13476440551');
  assert.equal(await page.locator('.site-header').evaluate(el => getComputedStyle(el).position), 'sticky');
  const mobile = device !== 'desktop';
  assert.equal(await page.locator('.desktop-nav').isVisible(), !mobile);
  const menu = page.locator('#mobile-menu summary');
  if (mobile) await menu.press('Enter');
  const nav = page.locator('header nav:visible a');
  assert.ok(await nav.count() >= 5);
  assert.ok(await nav.evaluateAll(links => links.every(el => {
    const rect = el.getBoundingClientRect();
    return rect.left >= 0 && rect.right <= innerWidth && el.scrollWidth <= el.clientWidth + 1;
  })), device);
  await fits(page);
  if (await page.locator('#comparison').count()) {
    const bars = await page.locator('.fee-detail span').evaluateAll(elements =>
      elements.map(el => el.getBoundingClientRect().width / el.parentElement.getBoundingClientRect().width));
    assert.equal(bars.length, 3);
    bars.forEach((value, i) => assert.ok(Math.abs(value - [75, 220, 348][i] / 348) < .001));
  }
  if (mobile) {
    await page.keyboard.press('Escape');
    assert.ok(await menu.evaluate(el => el === document.activeElement && !el.parentElement.open));
  }
  await page.locator('#motion').click();
  assert.match(await page.locator('#motion').textContent(), /play/i);
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.locator('#motion').waitFor({state:'hidden'});
  await page.goto(origin + '/pricing/');
  assert.match(await page.locator('main').innerText(), /\$75/);
  await fits(page);
  await page.goto(origin + '/book.html');
  await fits(page);
  console.log(engine, device, 'navigation and layout passed');
}

async function events(page) {
  const data = await page.evaluate(() => window.dataLayer.filter(item => item.event && !item.event.startsWith('gtm.')));
  for (const item of data) assert.deepEqual(Object.keys(item), ['event']);
  return data.map(item => item.event);
}

async function analytics(page, origin, compare) {
  for (const [consent, gpc] of [['no', 'no'], ['yes', 'yes'], ['default', 'yes'], ['default', 'no'], ['yes', 'no']]) {
    await page.evaluate(([c,g]) => { sessionStorage.consent = c; sessionStorage.gpc = g; }, [consent, gpc]);
    await page.goto(origin + '/?utm_source=instagram&private=ignored');
    await page.locator('.header-phone').click();
    const booking = page.locator('main a[href*="/book.html"]').first();
    const enabled = consent !== 'no' && gpc === 'no';
    assert.equal(await booking.evaluate(el => el.href), origin + '/book.html' +
      (enabled ? '?utm_source=instagram' : ''));
    await booking.click();
    const expected = ['sms_click', 'booking_click', 'pricing_view'];
    assert.equal(await page.locator('#comparison').count(), Number(compare));
    if (compare) expected.push('competitor_comparison_view');
    for (const id of compare ? ['pricing', 'comparison'] : ['pricing']) {
      await page.locator('#' + id).evaluate(el => el.scrollIntoView());
      if (enabled) await page.waitForFunction(name => dataLayer.some(item => item.event === name),
        id === 'pricing' ? 'pricing_view' : 'competitor_comparison_view');
    }
    assert.deepEqual((await events(page)).sort(), enabled ? expected.sort() : []);
  }
}

async function booking(page, origin, mode, mock) {
  await page.goto(origin + '/book.html');
  const form = page.locator('#request');
  assert.equal(await form.getAttribute('data-mode'), mode);
  const submit = form.locator('[type=submit]');
  assert.equal(await submit.isDisabled(), mode === 'preview');
  assert.match(await page.locator('#quote').innerText(), /\$75/);
  if (mode === 'preview') return;
  await submit.click();
  assert.ok(await form.evaluate(el => !el.checkValidity()));
  assert.equal(await page.evaluate(() => window.mockCalls), 0);
  await form.locator('[name=name]').fill('Synthetic Test');
  await form.locator('[name=method]').selectOption('email');
  const contact = form.locator('[name=contact]');
  assert.equal(await contact.getAttribute('type'), 'email');
  await contact.fill('invalid');
  await form.locator('[name=consent]').check();
  assert.ok(await form.evaluate(el => !el.checkValidity()));
  await contact.fill('test@example.invalid');
  await form.locator('[name=species]').selectOption('both');
  assert.match(await page.locator('#quote').innerText(), /confirm/i);
  assert.ok(await form.evaluate(el => el.checkValidity()));
  await page.evaluate(data => { window.mock = data; }, mock);
  await submit.click();
  if (mode === 'office') {
    assert.equal(await page.evaluate(() => window.mockCalls), 1);
    if (mock.status === 200 && mock.ok && mock.created) await page.locator('#thanks').waitFor();
    else if (!mock.ok || mock.status !== 200) {
      await page.locator('#request button:enabled').waitFor();
      assert.ok(await page.locator('#result').innerText());
    }
  }
  const expected = ['booking_form_start'];
  if (mock?.status === 200 && mock.ok && mock.created) expected.push('booking_request_submitted');
  assert.deepEqual(await events(page), expected);
}

async function main() {
  const dir = fs.mkdtempSync(path.join(process.env.TMPDIR || path.dirname(root), '.browser-check-'));
  let server, browser;
  try {
    for (const name of ['website', 'assets', 'index.html', 'CNAME', 'robots.txt',
      ...fs.readdirSync(root).filter(n => /^confirmation.*\.html$/.test(n))]) {
      fs.cpSync(path.join(root, name), path.join(dir, name), {recursive:true});
    }
    const compare = execFileSync('python3', ['-c', 'import comparison; print(bool(comparison.render(75)))'],
      {cwd:path.join(dir, 'website')}).toString().trim() === 'True';
    server = spawn('python3', ['-u', '-c', `
import http.server as h
from functools import partial
h.ThreadingHTTPServer.request_queue_size = 32
s = h.ThreadingHTTPServer(('127.0.0.1', 0), partial(h.SimpleHTTPRequestHandler, directory="_site"))
print(s.server_port)
s.serve_forever()`], {cwd:dir, stdio:['ignore', 'pipe', 'ignore']});
    const origin = 'http://127.0.0.1:' + (await once(server.stdout, 'data'))[0].toString().trim();
    const executablePath = process.env.PLAYWRIGHT_EXECUTABLE_PATH ||
      (engine === 'chromium' && fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
    browser = await playwright[engine].launch({executablePath});
    for (const mode of ['legacy', 'office', 'preview']) {
      execFileSync('python3', ['website/build.py'], {cwd:dir, env:{...process.env, PETVAX_BOOKING:mode}});
      if (mode === 'legacy') {
        const devices = ['iPhone SE', 'iPhone 13', 'iPad Mini', 'desktop'];
        if (engine === 'chromium') devices.push('Pixel 7');
        for (const device of devices) {
          const page = await sandbox(browser, origin, device);
          await layout(page, origin, device);
          await page.close();
        }
      }
      const page = await sandbox(browser, origin, 'desktop');
      await page.goto(origin);
      if (mode === 'legacy') await analytics(page, origin, compare);
      await page.evaluate(() => { sessionStorage.consent = 'yes'; });
      if (mode === 'office') {
        for (const [status, ok, created] of [[422,true,true], [200,false,true], [200,true,false], [200,true,true]]) {
          await booking(page, origin, mode, {status, ok, created});
        }
      } else await booking(page, origin, mode);
      await page.close();
      console.log(engine, mode, 'passed');
    }
    assert.deepEqual(errors, []);
  } finally {
    server?.kill();
    await browser?.close();
    fs.rmSync(dir, {recursive:true, force:true});
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
