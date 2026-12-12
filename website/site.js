const frame = document.querySelector('#visit');
if (frame) {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = document.querySelector('#motion');
  const still = frame.src;
  let paused = false;
  function show(playing) {
    frame.src = playing ? frame.dataset.animation : still;
    toggle.textContent = playing ? 'Ⅱ  Pause animation' : '▷  Play animation';
    toggle.hidden = false;
  }
  toggle.onclick = () => {
    paused = frame.src !== still;
    show(!paused);
  };
  motion.onchange = () => show(!paused && !motion.matches);
  frame.onerror = () => {
    frame.onerror = null;
    frame.src = still;
    toggle.hidden = true;
  };
  show(!motion.matches);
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
  if (form.dataset.mode === 'office') {
    let key = crypto.randomUUID();
    button.disabled = false;
    form.onsubmit = async event => {
      event.preventDefault();
      if (button.disabled) return;
      const payload = Object.fromEntries(new FormData(form));
      payload.key = key;
      const src = new URLSearchParams(location.search).get('utm_source');
      if (['gbp','yelp','bing','chatgpt','google','instagram','referral'].includes(src)) payload.utm = src;
      button.disabled = true;
      result.textContent = 'Sending…';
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
          if (data.created) window.dataLayer?.push({event:'request_submitted'});
          return;
        }
      } catch {
        result.textContent = 'We could not confirm receipt. Retry here with the same details or call us.';
      }
      fields.forEach(el => el.disabled = false);
      button.disabled = false;
      result.focus();
    };
    form.oninput = () => { key = crypto.randomUUID(); };
  }
}
