// Hey Jude Cafe — shared script for every page
(function () {
  const SUPABASE_URL = 'https://ftfdbpimbxncmfzafvxc.supabase.co';
  // Publishable key: designed to be public. Row Level Security protects the data.
  const SUPABASE_KEY = 'sb_publishable_8y1OjSQPjQIA1yexrI-Nog_PUdm-Fus';
  const CAFE_TZ = 'Pacific/Auckland';

  async function api(path, options = {}) {
    const res = await fetch(`${SUPABASE_URL}${path}`, {
      ...options,
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', ...(options.headers || {}) },
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      const err = new Error((body && body.message) || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return body;
  }

  const escapeHtml = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const price = (n) => new Intl.NumberFormat('en-NZ', { style: 'currency', currency: 'NZD' }).format(Number(n));
  const slug = (s) => String(s).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  // Opening hours. Must match private.opening_hours() in the database.
  const hours = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    .map((day) => ({ day, open: '07:00', close: '15:00' }));
  const toMinutes = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
  function formatTime(value) {
    const mins = typeof value === 'number' ? value : toMinutes(value);
    const h = Math.floor(mins / 60), m = mins % 60;
    const h12 = ((h + 11) % 12) + 1;
    const suffix = h < 12 ? 'am' : 'pm';
    return m === 0 ? `${h12}${suffix}` : `${h12}:${String(m).padStart(2, '0')}${suffix}`;
  }
  function cafeNow() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-NZ', {
      timeZone: CAFE_TZ, weekday: 'long', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date()).map((x) => [x.type, x.value]));
    return { day: p.weekday, date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
  }
  const hoursFor = (dayName) => hours.find((h) => h.day === dayName);
  const dayNameOf = (isoDate) => new Date(isoDate + 'T12:00:00Z').toLocaleDateString('en-NZ', { weekday: 'long', timeZone: 'UTC' });
  function openStatus() {
    const now = cafeNow();
    const today = hoursFor(now.day);
    if (now.minutes >= toMinutes(today.open) && now.minutes < toMinutes(today.close)) {
      return { open: true, text: `Open now until ${formatTime(today.close)}` };
    }
    if (now.minutes < toMinutes(today.open)) return { open: false, text: `Closed. Opens today at ${formatTime(today.open)}` };
    const next = hours[(hours.indexOf(today) + 1) % 7];
    return { open: false, text: `Closed. Opens tomorrow at ${formatTime(next.open)}` };
  }

  // Every element marked data-status shows the live open/closed status
  function renderStatus() {
    const status = openStatus();
    document.documentElement.classList.toggle('cafe-open', status.open);
    document.querySelectorAll('[data-status]').forEach((el) => {
      el.classList.toggle('is-open', status.open);
      const text = el.querySelector('[data-status-text]') || el;
      text.textContent = status.text;
    });
    document.dispatchEvent(new CustomEvent('hj:status', { detail: status }));
    return status;
  }

  const toastEl = document.getElementById('toast');
  let toastTimer;
  function toast(message, isError = false) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.toggle('error', isError);
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 5000);
  }

  // Sample menu shown when the live menu database can't be reached (for example while
  // it's paused). Same dishes as the ordering system's sample menu; prices are placeholders.
  const SAMPLE = (() => {
    const names = ['Coffee', 'Other drinks', 'Breakfast', 'Lunch', 'Cabinet'];
    const categories = names.map((name, i) => ({ id: i + 1, name, sort_order: i + 1 }));
    const rows = [
      ['Coffee', 'Flat White', 'Double shot with silky steamed milk', 5.5, 3, '/images/menu/flat-white.webp'],
      ['Coffee', 'Cappuccino', 'Espresso, steamed milk, thick foam and chocolate dusting', 5.5, 3],
      ['Coffee', 'Long Black', 'Double shot over hot water', 5, 2, '/images/menu/long-black.webp'],
      ['Coffee', 'Mocha', 'Espresso, chocolate and steamed milk', 6, 4],
      ['Other drinks', 'Hot Chocolate', 'Rich chocolate with steamed milk', 5.5, 3],
      ['Other drinks', 'English Breakfast Tea', 'A pot of loose-leaf tea', 5, 2],
      ['Other drinks', 'Iced Coffee', 'Espresso, milk, ice cream and cream', 7.5, 4],
      ['Other drinks', 'Fresh Orange Juice', 'Squeezed to order', 6.5, 3],
      ['Breakfast', 'Eggs Benedict', 'Poached eggs, bacon and hollandaise on toasted sourdough', 22, 15, '/images/menu/eggs-benedict.webp'],
      ['Breakfast', 'Smashed Avocado', 'Avocado, feta and a poached egg on sourdough', 18.5, 12, '/images/menu/smashed-avocado.webp'],
      ['Breakfast', 'Big Breakfast', 'Eggs, bacon, sausage, hash brown, mushrooms and toast', 25, 18, '/images/menu/big-breakfast.webp'],
      ['Breakfast', 'Bircher Muesli', 'Oats soaked overnight with apple, yoghurt and berries', 14, 5],
      ['Lunch', 'Chicken Burger', 'Crumbed chicken, slaw and aioli with fries', 21, 15],
      ['Lunch', 'Steak Sandwich', 'Sirloin, caramelised onion and rocket on ciabatta', 24, 16],
      ['Lunch', 'Seafood Chowder', 'Creamy chowder with toasted bread', 19.5, 10],
      ['Cabinet', 'Cinnamon Roll', 'Baked this morning', 6, 2, '/images/cinnamon-roll.webp'],
      ['Cabinet', 'Blueberry Muffin', 'Served warm with butter', 5.5, 2, '/images/menu/blueberry-muffin.webp'],
      ['Cabinet', 'Carrot Cake', 'With cream cheese icing', 7.5, 2],
    ];
    const items = rows.map(([cat, name, description, p, prep, image], i) => ({
      id: 1000 + i, category_id: names.indexOf(cat) + 1, name, description, price: p, prep_time_minutes: prep, image_url: image || null,
    }));
    return { categories, items };
  })();

  // Live menu first; the sample menu if the database can't be reached.
  async function loadMenu() {
    try {
      const [categories, items] = await Promise.all([
        api('/rest/v1/categories?select=id,name,sort_order&order=sort_order.asc'),
        api('/rest/v1/menu_items?select=id,category_id,name,description,price,prep_time_minutes,image_url&is_available=eq.true&order=name.asc'),
      ]);
      return { categories, items, live: true };
    } catch (err) {
      console.warn('Live menu unavailable, showing the sample menu', err);
      return { categories: SAMPLE.categories, items: SAMPLE.items, live: false };
    }
  }

  window.HJ = { api, escapeHtml, price, slug, hours, toMinutes, formatTime, cafeNow, hoursFor, dayNameOf, openStatus, renderStatus, toast, loadMenu };

  // ----- Header: mobile menu and scrolled border
  const header = document.getElementById('siteHeader');
  const nav = document.getElementById('siteNav');
  const toggle = document.getElementById('menuToggle');
  const toggleLabel = toggle.querySelector('.menu-label');
  function setNav(open) {
    nav.classList.toggle('open', open);
    toggle.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggleLabel.textContent = open ? 'Close' : 'Menu';
  }
  toggle.addEventListener('click', () => setNav(!nav.classList.contains('open')));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { setNav(false); toggle.focus(); } });
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setNav(false); });
  // Tapping outside the open menu closes it
  document.addEventListener('click', (e) => {
    if (nav.classList.contains('open') && !nav.contains(e.target) && !toggle.contains(e.target)) setNav(false);
  });

  // ----- Back to top: appears once you've scrolled a screen or so
  const toTop = document.getElementById('toTop');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  toTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: still.matches ? 'auto' : 'smooth' });
    document.querySelector('.brand').focus({ preventScroll: true });
  });

  let ticking = false;
  function onScroll() {
    header.classList.toggle('scrolled', window.scrollY > 8);
    const show = window.scrollY > window.innerHeight * 0.9;
    if (show === toTop.hidden) {
      toTop.hidden = !show;
      requestAnimationFrame(() => toTop.classList.toggle('show', show));
    }
    ticking = false;
  }
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(onScroll);
  }, { passive: true });

  // ----- Maps and players from other sites load only when asked
  // (they can set their own cookies, so nothing loads until you click)
  document.querySelectorAll('[data-embed-src]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const frame = document.createElement('iframe');
      frame.src = btn.dataset.embedSrc;
      frame.title = btn.dataset.embedTitle;
      frame.className = btn.dataset.embedClass || '';
      if (btn.dataset.embedAllow) frame.allow = btn.dataset.embedAllow;
      frame.referrerPolicy = 'no-referrer-when-downgrade';
      frame.tabIndex = 0;
      btn.closest('.embed-load').replaceWith(frame);
      frame.focus();
    });
  });

  // ----- Shared form helpers for the booking and contact forms
  // busy(button, true, 'Sending…') shows a spinner and stops double submits
  function busy(button, on, label) {
    if (on) { button.dataset.label = button.textContent; button.textContent = label; }
    else if (button.dataset.label) { button.textContent = button.dataset.label; }
    button.disabled = on;
    button.classList.toggle('is-busy', on);
    button.setAttribute('aria-busy', String(on));
  }
  window.HJ.busy = busy;

  // ----- Section entrances: once, just before fully in view
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('visible'));
  }

  renderStatus();
  setInterval(renderStatus, 60000);
  onScroll();
})();
