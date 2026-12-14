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
if (document.readyState !== 'complete') {
  loading('Loading PetVax…', 'initial');
  window.addEventListener('load', () => {
    if (waiting === 'initial') finishLoading();
  }, {once:true});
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
// Only approved sources travel to the request page. Never forward arbitrary URL parameters.
const source = new URLSearchParams(location.search).get('utm_source')?.toLowerCase();
const campaign = ['gbp','yelp','bing','chatgpt','google','instagram','referral'].includes(source) ? source : '';
if (campaign) {
  for (const link of document.querySelectorAll('a[href="/book.html"]')) {
    link.search = '?utm_source=' + campaign;
  }
}
function measure(event) {
  if (window.petvaxAnalyticsConsent === true && navigator.globalPrivacyControl !== true) {
    window.dataLayer?.push({event});
  }
}
document.addEventListener('click', event => {
  const link = event.target.closest?.('a');
  if (!link || event.defaultPrevented) return;
  if (link.protocol === 'tel:') measure('phone_click');
  else if (link.protocol === 'sms:') measure('sms_click');
  else if (link.origin === location.origin && link.pathname === '/book.html') measure('appointment_request');
});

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
  const result = document.querySelector('#result');
  const button = form.querySelector('button');
  const updateContact = () => {
    const email = f.method.value === 'email';
    f.contact.type = email ? 'email' : 'tel';
    f.contact.autocomplete = f.contact.type;
    document.querySelector('#channel').textContent = email ? 'Email address' : 'Phone number';
  };
  const updatePrice = () => {
    document.querySelector('#quote').textContent = f.service.value === 'vaccine' && f.species.value !== 'both'
      ? form.dataset.price + ' per visit, including a pre-vaccination health exam and one vaccine for one pet. Each additional vaccine is ' + form.dataset.price + '. Certificate emailed within 24 hours of vaccination.'
      : 'Each additional vaccine is ' + form.dataset.price + '. PetVax will confirm the total for multiple pets or other services before scheduling.';
  };
  f.method.onchange = updateContact;
  f.service.onchange = f.species.onchange = updatePrice;
  updateContact();
  updatePrice();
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
        if (!response.ok || !data.ok) {
          result.textContent = response.status === 422 ? 'Check your name, contact details and consent.' :
            response.status === 429 ? 'Please wait before trying again or text us.' :
            'We could not save your request. Please try again or text us.';
        } else {
          form.reset();
          form.hidden = true;
          document.querySelector('#thanks').hidden = false;
          document.querySelector('#thanks').focus();
          if (data.created) measure('request_submitted');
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
