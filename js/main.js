(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SMS = '+14095503934', MAIL = 'premiermobiletransportation@gmail.com';

  /* Header menu */
  const nav = $('#nav'), menuBtn = $('.menu-btn');
  const setMenu = open => { nav.classList.toggle('is-open', open); menuBtn.setAttribute('aria-expanded', open); };
  menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); }
  });

  /* Videos. Visitors who ask for less motion keep the stills. */
  const addVideo = box => {
    const v = document.createElement('video');
    v.muted = v.loop = v.playsInline = true;
    v.poster = $('img', box).src;
    v.src = innerWidth <= 760 && box.dataset.videoSmall || box.dataset.video;
    v.setAttribute('aria-hidden', 'true');
    v.addEventListener('error', () => v.remove());
    box.append(v);
    return v;
  };
  if (!calm) {
    // Each clip loads as it comes near the screen and pauses when it leaves
    $$('[data-video]').forEach(box => {
      let v;
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting) { v = v || addVideo(box); v.play().catch(() => {}); }
        else if (v) v.pause();
      }, { rootMargin: '200px' }).observe(box);
    });
  }

  /* Quote form */
  const form = $('#quote'), f = form.elements;
  const steps = $$('[data-step]', form);
  const title = $('#quote-title'), stepText = $('#quote-step');
  const TITLES = ['Plan your ride', 'A little more about it', 'Your request is ready'];

  const now = new Date();
  f.travel_date.min = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  const showStep = (n, focus = true) => {
    steps.forEach(s => { s.hidden = +s.dataset.step !== n; });
    title.textContent = TITLES[n - 1];
    stepText.textContent = n < 3 ? `Step ${n} of 2` : '';
    if (focus) {
      title.focus({ preventScroll: true });
      if (form.getBoundingClientRect().top < 80) form.scrollIntoView({ block: 'start' });
    }
  };

  const MESSAGES = {
    service: 'Choose a service', pickup: 'Add a pickup location', destination: 'Add a destination',
    passengers: 'Enter 1 to 99 passengers', full_name: 'Add your name'
  };
  const clearError = el => {
    el.removeAttribute('aria-invalid');
    const old = $('.err', el.closest('label'));
    if (old) old.remove();
  };
  const setError = (el, msg) => {
    clearError(el);
    el.setAttribute('aria-invalid', 'true');
    const s = document.createElement('span');
    s.className = 'err';
    s.textContent = msg;
    el.closest('label').append(s);
  };
  const problem = el => {
    if (el.name === 'travel_date' && !el.validity.valid) return el.validity.rangeUnderflow ? 'Choose today or later' : 'Choose a date';
    if (el.required && el.type !== 'checkbox' && !el.value.trim()) return MESSAGES[el.name];
    return el.validity.valid ? '' : MESSAGES[el.name] || 'Check this field';
  };
  const checkStep = n => {
    let first = null;
    $$('input, select, textarea', steps[n - 1]).forEach(el => {
      const msg = problem(el);
      if (msg) { setError(el, msg); first = first || el; } else clearError(el);
    });
    if (first) first.focus();
    return !first;
  };
  form.addEventListener('input', e => {
    clearError(e.target);
  });

  const tripSummary = () => {
    const d = new Date(f.travel_date.value + 'T12:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    const n = f.passengers.value;
    return `${f.pickup.value.trim()} to ${f.destination.value.trim()}, ${d}, ${n} ${n === '1' ? 'passenger' : 'passengers'}`;
  };

  const next = () => {
    if (!checkStep(1)) return;
    $('#trip-line').textContent = tripSummary();
    showStep(2);
  };
  $('[data-next]').addEventListener('click', next);
  $('[data-back]').addEventListener('click', () => showStep(1));
  $('[data-reset]').addEventListener('click', () => { form.reset(); showStep(1); });

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!steps[0].hidden) return next();   // Enter pressed on step 1
    if (steps[1].hidden || !checkStep(2)) return;
    // There is no server behind this form. The visitor sends the request by text or email.
    const line = tripSummary();
    $('#done-line').textContent = line;
    const extra = f.details.value.trim(), time = f.pickup_time.value;
    const body = `Hi PMT, I'd like a quote. ${f.service.value}: ${line}${time ? `, pickup at ${time}` : ''}. Vehicle: ${f.vehicle.value}. Name: ${f.full_name.value.trim()}.${extra ? ' ' + extra : ''}`;
    $('#sms-trip').href = `sms:${SMS}?body=${encodeURIComponent(body)}`;
    $('#mail-trip').href = `mailto:${MAIL}?subject=${encodeURIComponent('Quote request: ' + f.service.value)}&body=${encodeURIComponent(body)}`;
    showStep(3);
  });

  /* Any "quote" link opens the form with what the visitor already chose */
  const openQuote = (values = {}) => {
    setMenu(false);
    showStep(1, false);
    Object.entries(values).forEach(([k, v]) => { f[k].value = v; clearError(f[k]); });
    form.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    const empty = ['service', 'pickup', 'destination', 'travel_date', 'passengers'].map(n => f[n]).find(el => !el.value);
    (empty || $('[data-next]')).focus({ preventScroll: true });
  };
  $$('[data-quote]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    const { service, vehicle } = a.dataset;
    openQuote({ ...(service && { service }), ...(vehicle && { vehicle }) });
  }));

  /* Services */
  const services = $$('.service'), photos = $$('.services-photo img');
  const openService = i => {
    services.forEach((s, j) => {
      s.classList.toggle('is-open', j === i);
      $('button', s).setAttribute('aria-expanded', j === i);
      $('.service-body', s).hidden = j !== i;
    });
    const current = photos.findIndex(p => p.classList.contains('is-on'));
    if (current === i) return;
    photos.forEach((p, j) => { p.classList.toggle('was-on', j === current); p.classList.toggle('is-on', j === i); });
  };
  services.forEach((s, i) => $('button', s).addEventListener('click', () => openService(i)));

  /* Airport map. Points are projected from real coordinates. */
  const PLACES = {
    IAH: { x: 101, y: 142, name: 'Houston Bush Airport (IAH)', air: 1, dx: 0, dy: -22, a: 'middle' },
    HOU: { x: 125, y: 295, name: 'Houston Hobby Airport (HOU)', air: 1, dx: 0, dy: 44, a: 'middle' },
    BPT: { x: 616, y: 157, name: 'Jack Brooks Regional Airport (BPT)', air: 1, dx: -18, dy: 22, a: 'end' },
    Beaumont: { x: 574, y: 99, name: 'Beaumont, TX', dx: -8, dy: -20, a: 'middle' },
    'Port Arthur': { x: 647, y: 187, name: 'Port Arthur, TX', dx: -6, dy: 32, a: 'middle' },
    Orange: { x: 727, y: 93, name: 'Orange, TX', dx: 9, dy: -20, a: 'end' }
  };

  const NS = 'http://www.w3.org/2000/svg';
  Object.entries(PLACES).forEach(([key, p]) => {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'place' + (p.air ? ' air' : ''));
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', p.air ? 11 : 8);
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', p.x + p.dx); t.setAttribute('y', p.y + p.dy); t.setAttribute('text-anchor', p.a);
    t.textContent = p.label || key;
    g.append(c, t);
    $('#places').append(g);
    p.g = g;
  });
  const route = $('#route');
  let fromAirport = true;
  const routeEnds = () => {
    const a = $('input[name=ap]:checked').value, b = $('input[name=pl]:checked').value;
    return fromAirport ? [a, b] : [b, a];
  };
  const drawRoute = () => {
    const [from, to] = routeEnds(), A = PLACES[from], B = PLACES[to];
    Object.entries(PLACES).forEach(([k, p]) => p.g.classList.toggle('on', k === from || k === to));
    const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, side = fromAirport ? 1 : -1;
    route.setAttribute('d', `M${A.x} ${A.y} Q${mx + (B.y - A.y) * .16 * side} ${my - (B.x - A.x) * .16 * side} ${B.x} ${B.y}`);
    $('#route-text').textContent = `${A.name} to ${B.name}`;
    // PMT publishes a set airport rate for Beaumont and Houston only
    const set = [from, to].includes('Beaumont') && ![from, to].includes('BPT');
    $('#route-price').textContent = set ? '$450 one way, $800 round trip' : 'Send your date and PMT will price this route.';
    if (!calm && route.animate) {
      const L = route.getTotalLength();
      route.animate([{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }], { duration: 700, easing: 'ease-out' });
    }
  };
  $$('.chips input').forEach(i => i.addEventListener('change', drawRoute));
  $('#route-swap').addEventListener('click', () => { fromAirport = !fromAirport; drawRoute(); });
  $('#route-cta').addEventListener('click', e => {
    e.preventDefault();
    const [from, to] = routeEnds();
    openQuote({ service: 'Airport transfer', pickup: PLACES[from].name, destination: PLACES[to].name });
  });
  drawRoute();

  /* Fleet: swipe, arrows or thumbnails. Tap a photo to see it whole. */
  const viewer = $('#viewer');
  let open = null;
  const drawViewer = () => {
    const { slides, i } = open, img = $('img', slides[i]);
    $('#viewer-img').src = img.src;
    $('#viewer-img').alt = img.alt;
    $('#viewer-label').textContent = `${slides[i].dataset.label}, ${i + 1} of ${slides.length}`;
  };
  const moveViewer = d => {
    open.i = (open.i + d + open.slides.length) % open.slides.length;
    drawViewer();
  };
  $$('[data-view]').forEach(b => b.addEventListener('click', () => moveViewer(+b.dataset.view)));
  $('#viewer-close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
  viewer.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') moveViewer(-1);
    if (e.key === 'ArrowRight') moveViewer(1);
  });
  viewer.addEventListener('close', () => {
    const { go, i, slides } = open;
    go(i, true);
    slides[i].focus({ preventScroll: true });
  });

  $$('.ride').forEach(ride => {
    const track = $('.track', ride), slides = $$('.slide', ride), label = $('.ride-label', ride);
    let now = -1;
    const thumbs = slides.map((s, i) => {
      const b = document.createElement('button'), im = $('img', s).cloneNode();
      b.type = 'button';
      b.setAttribute('aria-label', `Show ${s.dataset.label.toLowerCase()}`);
      im.alt = '';
      b.append(im);
      b.addEventListener('click', () => go(i));
      return b;
    });
    $('.thumbs', ride).append(...thumbs);
    const mark = i => {
      if (i === now) return;
      now = i;
      label.textContent = `${slides[i].dataset.label}, ${i + 1} of ${slides.length}`;
      thumbs.forEach((b, j) => b.setAttribute('aria-pressed', j === i));
      slides.forEach((s, j) => { s.tabIndex = j === i ? 0 : -1; });
    };
    const go = (i, instant) => track.scrollTo({ left: i * track.clientWidth, behavior: instant || calm ? 'instant' : 'smooth' });
    track.addEventListener('scroll', () => mark(Math.round(track.scrollLeft / track.clientWidth)), { passive: true });
    new ResizeObserver(() => go(now, true)).observe(track);
    $$('[data-dir]', ride).forEach(b => b.addEventListener('click', () => go((now + +b.dataset.dir + slides.length) % slides.length)));
    slides.forEach((s, i) => s.addEventListener('click', () => { open = { slides, i, go }; drawViewer(); viewer.showModal(); }));
    mark(0);
  });
  /* Step line fills with scroll */
  const list = $('#steps');
  const fill = () => {
    const r = list.getBoundingClientRect(), vh = innerHeight;
    const p = calm ? 1 : Math.min(1, Math.max(0, (vh * .85 - r.top) / (vh * .45 + r.height * .3)));
    list.style.setProperty('--p', p.toFixed(3));
  };
  addEventListener('scroll', fill, { passive: true });
  addEventListener('resize', fill);
  fill();

  /* Hide the mobile bar while the form itself is on screen */
  new IntersectionObserver(([e]) => $('#mobile-bar').classList.toggle('is-hidden', e.isIntersecting), { threshold: .15 }).observe(form);
})();
