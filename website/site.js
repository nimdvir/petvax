import { isPaused, nextPet, petArt } from './pet-art.js';

const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const loader = document.querySelector('#loading');
const frame = document.querySelector('#visit');
const toggle = document.querySelector('#motion');
let paused = isPaused();
const plays = () => !paused && !motion.matches && !document.hidden && !navigator.connection?.saveData;

// Use <img> only. A failed animation falls back to its own first frame, then text alone.
function display(img, animate) {
  const src = animate && !img.dataset.failed ? img.dataset.animation : img.dataset.still;
  if (img.getAttribute('src') === src) return;
  img.onerror = () => {
    if (src === img.dataset.still) {
      img.style.visibility = 'hidden';
      return;
    }
    img.dataset.failed = 'true';
    display(img, false);
  };
  img.src = src;
}
function artwork({animation, still}, width) {
  const img = new Image(width, width * 3 / 4);
  img.alt = '';
  img.referrerPolicy = 'no-referrer';
  img.decoding = 'async';
  img.fetchPriority = 'low';
  img.dataset.animation = animation;
  img.dataset.still = still;
  return img;
}

const visible = new Set();
let start, stop, busy, waiting, frozen;
function refreshArt() {
  const play = plays();
  toggle.hidden = motion.matches || !!navigator.connection?.saveData;
  toggle.textContent = paused ? 'Play animations' : 'Pause animations';
  if (busy) display(busy, play && !frozen);
  // Only the illustration closest to the reader moves. A pending loader takes priority.
  let active, nearest = Infinity;
  if (play && !busy) {
    for (const img of visible) {
      const box = img.getBoundingClientRect();
      const distance = Math.abs(box.top + box.height / 2 - innerHeight / 2);
      if (distance < nearest) {
        nearest = distance;
        active = img;
      }
    }
  }
  for (const img of visible) display(img, img === active);
}

function finishLoading() {
  clearTimeout(start);
  clearTimeout(stop);
  waiting = null;
  loader.hidden = true;
  busy?.remove();
  busy = null;
  refreshArt();
}
function loading(label, reason = 'request') {
  finishLoading();
  waiting = reason;
  start = setTimeout(() => {
    busy = artwork(petArt(nextPet()), 88);
    frozen = false;
    loader.querySelector('span').textContent = label;
    loader.append(busy);
    loader.hidden = false;
    refreshArt();
    stop = setTimeout(() => {
      if (reason === 'navigation') return finishLoading();
      frozen = true;
      refreshArt();
    }, 4200);
  }, 300);
}
window.addEventListener('pageshow', event => {
  if (event.persisted) {
    paused = isPaused();
    finishLoading();
  }
});
// Real same-tab navigations only. Never delay a fast page, anchor jump or modified click.
document.addEventListener('click', event => {
  const link = event.target.closest?.('a');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
      event.altKey || event.shiftKey || link.target || link.hasAttribute('download') ||
      link.origin !== location.origin || link.pathname === location.pathname || waiting === 'request') return;
  loading('Loading PetVax…', 'navigation');
});

toggle.onclick = () => {
  paused = !paused;
  try { sessionStorage.setItem('petvax.pause', paused ? '1' : '0'); } catch { /* Per-page control. */ }
  refreshArt();
};
const images = [];
if (frame) {
  frame.dataset.still = frame.getAttribute('src');
  images.push(frame);
}
// Seven is coprime with 30 and skips past every placement on the previous page.
const first = nextPet('page') * 7;
document.querySelectorAll('.mascot').forEach((slot, i) => {
  const img = artwork(petArt(first + i, slot.dataset.kind), 144);
  slot.append(img);
  images.push(img);
});
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const {target, intersectionRatio} of entries) {
      if (intersectionRatio >= 0.15) visible.add(target);
      else {
        visible.delete(target);
        if (target.hasAttribute('src')) display(target, false);
      }
    }
    refreshArt();
  }, {threshold:0.15});
  images.forEach(img => observer.observe(img));
  let settled;
  window.addEventListener('scroll', () => {
    clearTimeout(settled);
    settled = setTimeout(refreshArt, 120);
  }, {passive:true});
} else {
  for (const img of images) {
    img.loading = 'lazy';
    display(img, false);
  }
  if (frame) visible.add(frame);
}
refreshArt();
motion.addEventListener('change', refreshArt);
navigator.connection?.addEventListener?.('change', refreshArt);
document.addEventListener('visibilitychange', refreshArt);
// Native disclosure remains usable without JS; close it after a navigation or Escape.
const mobileMenu = document.querySelector('#mobile-menu');
if (mobileMenu) {
  mobileMenu.querySelectorAll('nav a').forEach(link => link.addEventListener('click', () => { mobileMenu.open = false; }));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mobileMenu.open) {
      mobileMenu.open = false;
      mobileMenu.querySelector('summary').focus();
    }
  });
  document.addEventListener('click', event => {
    if (mobileMenu.open && !mobileMenu.contains(event.target)) mobileMenu.open = false;
  });
}
// Carry only fixed campaign labels, never free text or contact details.
// A consented visitor can read other pages before entering the booking flow.
function campaignLabels(query, labels, consent) {
  const key = 'petvax.campaign';
  let params = new URLSearchParams(query);
  const approved = new URLSearchParams();
  try {
    if (consent !== true || params.has('utm_source')) sessionStorage.removeItem(key);
    else params = new URLSearchParams(sessionStorage.getItem(key) || '');
  } catch { /* Only use the current URL when storage is unavailable. */ }
  if (consent === false) return approved;
  for (const [name, values] of Object.entries(labels)) {
    const value = params.get(name)?.toLowerCase();
    if (values.includes(value) && params.getAll(name).length === 1) approved.set(name, value);
  }
  if (!approved.has('utm_source')) return new URLSearchParams();
  if (consent === true) {
    try { sessionStorage.setItem(key, approved.toString()); } catch {}
  }
  return approved;
}
const attribution = campaignLabels(location.search, window.petvaxLabels || {}, window.petvaxAnalyticsConsent);
const campaign = attribution.get('utm_source');
if (campaign) {
  for (const link of document.querySelectorAll('a[href="/book.html"]')) {
    link.search = attribution.toString();
  }
}

const chart = document.querySelector('#comparison');
if (chart && Date.now() >= Date.parse(chart.dataset.expires)) chart.remove();

const preference = document.querySelector('#analytics-choice');
if (preference) {
  preference.hidden = false;
  const input = preference.querySelector('select');
  input.value = window.petvaxAnalyticsConsent === true ? 'yes' :
    window.petvaxAnalyticsConsent === false ? 'no' : 'default';
  input.disabled = navigator.globalPrivacyControl === true;
  input.onchange = () => {
    try {
      if (input.value === 'default') localStorage.removeItem('petvax.measure');
      else localStorage.setItem('petvax.measure', input.value);
      location.reload();
    } catch {
      input.value = 'default';
      preference.querySelector('output').textContent = 'Browser storage is unavailable.';
    }
  };
}
// Owner approved event names by default on December 26, 2026. Off and GPC always win.
function measure(event) {
  if (window.petvaxAnalyticsConsent !== false && navigator.globalPrivacyControl !== true &&
      document.body.dataset.mode !== 'preview') {
    (window.dataLayer ||= []).push({event});
  }
}
document.addEventListener('click', event => {
  const link = event.target.closest?.('a');
  if (!link || event.defaultPrevented) return;
  if (link.protocol === 'tel:') measure('phone_click');
  else if (link.protocol === 'sms:') measure('sms_click');
  else if (link.hasAttribute('data-review')) measure('review_link_click');
  else if (link.origin === location.origin && link.pathname === '/book.html') measure('booking_click');
});
if ('IntersectionObserver' in window) {
  const views = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      measure(entry.target === chart ? 'competitor_comparison_view' : 'pricing_view');
      views.unobserve(entry.target);
    }
  });
  document.querySelectorAll('#pricing,main[data-pricing],#comparison').forEach(el => views.observe(el));
}

for (const block of document.querySelectorAll('.share-copy')) {
  if (!navigator.clipboard) continue;
  const button = block.querySelector('button');
  const status = block.querySelector('output');
  button.hidden = false;
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(block.querySelector('p').textContent);
      status.textContent = 'Message copied.';
      if (location.pathname === '/referrals/') measure('referral_share');
    } catch {
      status.textContent = 'Select the message above and copy it manually.';
    }
  };
}

const search = document.querySelector('#find');
if (search) {
  search.oninput = () => {
    const term = search.value.trim().toLowerCase();
    let count = 0;
    for (const item of document.querySelectorAll('#breeds li')) {
      item.hidden = !item.textContent.toLowerCase().includes(term);
      if (!item.hidden) count++;
    }
    document.querySelector('#matches').textContent = count ? count + ' matches' : 'No match. You can enter any breed at intake.';
  };
}
const form = document.querySelector('#request');
if (form) {
  const f = form.elements;
  form.addEventListener('input', () => measure('booking_form_start'), {once: true});
  if (form.dataset.mode === 'legacy') {
    for (const [name, value] of attribution) {
      const field = document.createElement('input');
      field.type = 'hidden';
      field.name = name;
      field.value = value;
      form.append(field);
    }
  }
  if (f.referral_code) {
    const report = () => {
      if (!f.referral_code.value || !f.referral_code.validity.valid) return;
      measure('referral_code_entered');
      f.referral_code.removeEventListener('change', report);
    };
    f.referral_code.addEventListener('change', report);
  }
  const result = document.querySelector('#result');
  const button = form.querySelector('button');
  const updateContact = () => {
    const email = f.method.value === 'email';
    f.contact.type = email ? 'email' : 'tel';
    f.contact.autocomplete = f.contact.type;
    f.contact.setCustomValidity('');
    f.contact.oninput = () => {
      const digits = f.contact.value.replace(/\D/g, '');
      const invalid = !email && f.contact.value && (digits.length < 7 || digits.length > 15 || /[a-z]/i.test(f.contact.value));
      f.contact.setCustomValidity(invalid ? 'Enter a phone number with 7 to 15 digits.' : '');
    };
    f.contact.oninput();
    document.querySelector('#channel').textContent = email ? 'Email address' : 'Phone number';
  };
  const updatePrice = () => {
    document.querySelector('#quote').textContent = f.service.value === 'vaccine' && f.species.value !== 'both'
      ? form.dataset.quote
      : 'PetVax will confirm the total for multiple pets or other services before scheduling. Each additional vaccine is $' + form.dataset.additional + '.';
  };
  f.method.onchange = updateContact;
  f.service.onchange = f.species.onchange = updatePrice;
  updateContact();
  updatePrice();
  if (form.dataset.mode === 'preview') {
    form.addEventListener('submit', event => event.preventDefault());
  }
  if (form.dataset.mode === 'legacy') {
    form.addEventListener('submit', () => loading('Sending your request…'));
  }
  if (form.dataset.mode === 'office') {
    let key = crypto.randomUUID();
    button.disabled = false;
    form.onsubmit = async event => {
      event.preventDefault();
      if (button.disabled) return;
      const payload = Object.fromEntries(new FormData(form));
      payload.key = key;
      if (campaign) payload.utm = campaign;
      button.disabled = true;
      result.textContent = 'Sending…';
      loading('Sending your request…');
      const fields = Array.from(form.querySelectorAll('input, textarea, select'));
      fields.forEach(el => el.disabled = true);
      try {
        const response = await fetch(form.dataset.endpoint, {
          method:'POST', credentials:'omit', headers:{'Content-Type':'application/json'},
          body:JSON.stringify(payload), signal:AbortSignal.timeout(15000)
        });
        const data = await response.json();
        if (!response.ok || data.ok !== true) {
          result.textContent = response.status === 422 ? 'Check your name, contact details and consent.' :
            response.status === 429 ? 'Please wait before trying again or text us.' :
            'We could not save your request. Please try again or text us.';
        } else {
          form.reset();
          form.hidden = true;
          document.querySelector('#thanks').hidden = false;
          document.querySelector('#thanks').focus();
          if (data.created === true) measure('booking_request_submitted');
          return;
        }
      } catch {
        result.textContent = 'We could not confirm receipt. Retry here with the same details or text us.';
      } finally {
        finishLoading();
      }
      fields.forEach(el => el.disabled = false);
      button.disabled = false;
      result.focus();
    };
    form.oninput = () => { key = crypto.randomUUID(); };
  }
}
