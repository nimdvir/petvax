// Run in Node on the legacy or Office build. No browser, network or form submission.
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');
const {join} = require('node:path');
const read = file => readFileSync(join(__dirname, '../_site', file), 'utf8');
const storage = new Map();
const site = read('site.js').replace(/^import .*?;\n/, '');
const noop = () => {};

function load(file, search = '', consent = 'yes', gpc = false) {
  const html = read(file);
  const mode = html.match(/<body data-mode="(.*?)"/)[1];
  assert.notEqual(mode, 'preview');
  const clicks = [], events = {}, fields = {}, views = [];
  const button = {};
  let response;
  const link = new URL('https://www.petvax.org/book.html');
  const form = {
    dataset: {mode, quote: '$75'}, querySelector: () => button,
    querySelectorAll: () => [], reset: noop,
    append: ({name, value}) => { fields[name] = value; },
    addEventListener: (name, fn) => { events[name] = fn; },
    elements: {method: {}, contact: {value:'', setCustomValidity:noop}, species:{}, service:{value:'vaccine'}}
  };
  const ids = {'#motion':{}, '#loading':{}, '#quote':{}, '#channel':{}};
  if (file === 'book.html') {
    ids['#request'] = form;
    ids['#thanks'] = ids['#result'] = {focus:noop};
  }
  if (html.includes('id="comparison"')) ids['#comparison'] = {dataset:{expires:'2099-01-01'}};
  const document = {
    body: {dataset:{mode}}, referrer: '',
    createElement: () => ({}),
    getElementsByTagName: () => [{parentNode:{insertBefore:noop}}],
    querySelector: key => ids[key],
    querySelectorAll: key => {
      if (key === 'a[href="/book.html"]') return [link];
      if (key.startsWith('#pricing,') && file === 'index.html') return [{},ids['#comparison']].filter(Boolean);
      return [];
    },
    addEventListener: (name, fn) => { if (name === 'click') clicks.push(fn); }
  };
  const ctx = {
    URLSearchParams, document, location:{search, hash:'', origin:link.origin},
    navigator: {globalPrivacyControl:gpc}, localStorage:{getItem:()=>consent},
    sessionStorage:{getItem:k=>storage.get(k), setItem:(k,v)=>storage.set(k,v), removeItem:k=>storage.delete(k)},
    isPaused:()=>true, nextPet:()=>0, addEventListener:noop, matchMedia:()=>({addEventListener:noop}),
    crypto:{randomUUID:()=> 'synthetic'}, dataLayer:[], setTimeout:noop, clearTimeout:noop,
    AbortSignal:{timeout:noop}, FormData:class extends Map { constructor() { super([['name','Synthetic']]); } }, fetch:async()=>response,
    IntersectionObserver:class {
      constructor(callback) { this.callback = callback; }
      observe(target) { views.push(()=>this.callback([{target,isIntersecting:true}])); }
      unobserve() {}
    }
  };
  ctx.window = ctx;
  for (const [,script] of html.matchAll(/<script>(.*?)<\/script>/gs)) runInNewContext(script,ctx);
  runInNewContext(site,ctx);
  const click = url => {
    const anchor = new URL(url);
    anchor.hasAttribute = () => false;
    clicks.forEach(fn=>fn({target:{closest:()=>anchor}}));
  };
  async function submit(ok, created) {
    response = {ok, status:ok ? 200 : 422, json:async()=>({ok:true,created})};
    if (mode === 'office') await form.onsubmit({preventDefault:noop});
    else events.submit();
  }
  return {link, fields, click, events, submit, views, data:ctx.dataLayer};
}

const labels = '?utm_source=partnership&utm_medium=community&utm_campaign=local&utm_content=residents';
let page = load('index.html', labels+'&email=synthetic');
assert.equal(page.link.search, labels);
assert.equal(page.data.length, 0); // Unknown parameter blocked GTM.
page.click('sms:+13476440551');
page.click(page.link);
assert.equal(JSON.stringify(page.data), '[{"event":"sms_click"},{"event":"booking_click"}]');
assert.equal(page.views.length, read('index.html').includes('id="comparison"') ? 2 : 1);
page.views.forEach(view=>view());
assert.equal(page.data[2].event,'pricing_view');
if (page.views.length===2) assert.equal(page.data[3].event,'competitor_comparison_view');
const pricing = load('pricing/index.html');
assert.equal(pricing.link.search, labels);
assert.equal(pricing.data[0].event,'gtm.js');
const booking = load('book.html', pricing.link.search);
booking.events.input();
assert.equal(JSON.stringify(booking.data), '[{"event":"booking_form_start"}]');
if (booking.events.submit) assert.deepEqual(booking.fields, Object.fromEntries(new URLSearchParams(labels)));
else assert.deepEqual(booking.fields, {}); // No new fields in the Office payload.
for (const [consent,gpc] of [['no',false], ['yes',true]]) {
  page = load('index.html', labels, consent, gpc);
  page.click('sms:+13476440551');
  assert.equal(page.link.search, '');
  assert.equal(page.data.length, 0);
  assert.equal(storage.size, 0);
}
page = load('index.html',labels,null);
assert.equal(page.link.search,labels);
page.click('sms:+13476440551');
page.click(page.link);
page.views.forEach(view=>view());
// Events are on by default. Remembering campaign labels still needs a choice.
const byDefault = page.data.map(item=>item.event).filter(name=>name !== 'gtm.js');
assert.deepEqual(byDefault.slice(0,3), ['sms_click','booking_click','pricing_view']);
assert.equal(storage.size, 0);
assert.equal(load('index.html',labels,null,true).data.length,0);
assert.equal(load('pricing/index.html').link.search,'');
// Tag Assistant adds a numeric gtm_debug value. Nothing else unrecognized may load the tag.
const tagged = (query, consent = null, gpc = false) =>
  load('index.html', query, consent, gpc).data.some(item=>item.event === 'gtm.js');
assert.equal(tagged('?gtm_debug=1798341885738'), true);
assert.equal(tagged(labels+'&gtm_debug=1798341885738'), true);
for (const query of ['?gtm_debug=synthetic', '?gtm_debug=', '?gtm_debug=2125550100', '?gtm_debug=1798341885738&email=synthetic']) {
  assert.equal(tagged(query), false);
}
assert.equal(tagged('?gtm_debug=1798341885738', 'no'), false);
assert.equal(tagged('?gtm_debug=1798341885738', null, true), false);
for (const query of ['?utm_source=custom','?utm_medium=organic','?utm_source=gbp&utm_source=apple']) {
  assert.equal(load('index.html',query).link.search,'');
}
assert.equal(load('index.html','?utm_source=gbp&utm_content=synthetic').link.search,'?utm_source=gbp');
async function verifySubmission() {
  if (booking.events.submit) {
    await booking.submit();
    assert.equal(booking.data.length,1); // FormSubmit has no verifiable client receipt.
  } else {
    for (const [ok,created] of [[false,true],[true,false],[true,true]]) {
      const request = load('book.html');
      await request.submit(ok, created);
      assert.equal(request.data.length, Number(ok && created));
      if (ok && created) assert.equal(request.data[0].event,'booking_request_submitted');
    }
  }
  console.log('Campaign filtering, consent, view and click events and isolated intake passed.');
}
verifySubmission().catch(error=>{ console.error(error); process.exitCode=1; });
