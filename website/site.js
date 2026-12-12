const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const loader = document.querySelector('#loading');
const primary = loader.dataset.animation;
const frame = document.querySelector('#visit');
const toggle = document.querySelector('#motion');
let paused = false;
const plays = () => !paused && !motion.matches && !document.hidden && !navigator.connection?.saveData;

// URLs come only from the build manifest. Never insert third-party SVG markup.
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
function artwork(url, poster, width, height) {
  const img = new Image(width, height);
  img.alt = '';
  img.referrerPolicy = 'no-referrer';
  img.decoding = 'async';
  img.fetchPriority = 'low';
  img.dataset.animation = url;
  img.dataset.still = poster;
  return img;
}

let start, stop;
function finishLoading() {
  clearTimeout(start);
  clearTimeout(stop);
  loader.hidden = true;
  loader.querySelector('img')?.remove();
}
function loading(label) {
  finishLoading();
  start = setTimeout(() => {
    const img = artwork(primary, '/assets/visit.svg', 80, 45);
    loader.querySelector('span').textContent = label;
    loader.append(img);
    loader.hidden = false;
    display(img, plays());
    stop = setTimeout(finishLoading, 4200);
  }, 300);
}
if (document.readyState !== 'complete') {
  loading('Loading PetVax…');
  window.addEventListener('load', finishLoading, {once:true});
}
window.addEventListener('pageshow', finishLoading);

const visible = new Set();
function refreshArt() {
  const play = plays();
  const busy = loader.querySelector('img');
  if (busy && !play) display(busy, false);
  if (!frame) return;
  toggle.hidden = motion.matches || !!navigator.connection?.saveData;
  toggle.textContent = paused ? 'Play animations' : 'Pause animations';
  // Animate only the illustration closest to the reader's current section.
  let active, nearest = Infinity;
  for (const img of visible) {
    const box = img.getBoundingClientRect();
    const distance = Math.abs(box.top + box.height / 2 - innerHeight / 2);
    if (distance < nearest) {
      nearest = distance;
      active = img;
    }
  }
  for (const img of visible) display(img, play && img === active);
}
if (frame) {
  frame.dataset.still = frame.getAttribute('src');
  frame.dataset.animation = primary;
  toggle.onclick = () => { paused = !paused; refreshArt(); };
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
    observer.observe(frame);
    let settled;
    window.addEventListener('scroll', () => {
      clearTimeout(settled);
      settled = setTimeout(refreshArt, 120);
    }, {passive:true});
    const hero = document.querySelector('[data-dogs]');
    if (hero) {
      const dogs = JSON.parse(hero.dataset.dogs);
      let first = Math.floor(Math.random() * dogs.length);
      try {
        const previous = sessionStorage.getItem('petvax.dog');
        if (previous !== null && /^\d$/.test(previous)) first = (Number(previous) + 1) % dogs.length;
        sessionStorage.setItem('petvax.dog', first);
      } catch { /* Storage is optional. */ }
      document.querySelectorAll('.mascot').forEach((slot, i) => {
        const index = (first + i * 3) % dogs.length;
        const img = artwork(dogs[index], '/assets/dog-' + (index + 1) + '.svg', 120, 90);
        slot.append(img);
        observer.observe(img);
      });
    }
  } else {
    visible.add(frame);
  }
  refreshArt();
}
motion.addEventListener('change', refreshArt);
document.addEventListener('visibilitychange', refreshArt);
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
      ? form.dataset.price + ' for a visit with one vaccine for one pet.'
      : 'PetVax will confirm a quote before scheduling.';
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
            response.status === 429 ? 'Please wait before trying again or call us.' :
            'We could not save your request. Please try again or call us.';
        } else {
          form.reset();
          form.hidden = true;
          document.querySelector('#thanks').hidden = false;
          document.querySelector('#thanks').focus();
          if (data.created) measure('request_submitted');
          return;
        }
      } catch {
        result.textContent = 'We could not confirm receipt. Retry here with the same details or call us.';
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
