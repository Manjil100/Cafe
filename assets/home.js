// Home page: three dishes with photos, from the live menu (or the sample menu if it's offline).
(function () {
  const { loadMenu, escapeHtml, price, slug } = window.HJ;
  const list = document.getElementById('featured');
  const note = document.getElementById('featuredNote');
  const preferred = ['Benny Supreme', 'Eggs Benedict', 'Smashed Avocado', 'Big Breakfast', 'Cinnamon Roll', 'Flat White', 'Blueberry Muffin'];

  async function load() {
    // Placeholder cards while the dishes load
    list.innerHTML = Array.from({ length: 3 }, () =>
      '<div class="dish-card skeleton" aria-hidden="true"><span class="sk sk-photo"></span><span class="sk sk-line"></span><span class="sk sk-text"></span></div>').join('');
    const { categories, items, live } = await loadMenu();
    const rank = (i) => { const p = preferred.indexOf(i.name); return p === -1 ? 99 : p; };
    const picks = items.filter((i) => i.image_url).sort((a, b) => rank(a) - rank(b)).slice(0, 3);
    if (!picks.length) { list.closest('section').hidden = true; return; }
    const catName = (id) => (categories.find((c) => c.id === id) || {}).name || '';
    list.innerHTML = picks.map((i, n) => {
      const sm = i.image_url.replace(/\.webp$/, '-sm.webp');
      return `<a class="dish-card" href="/menu#${slug(catName(i.category_id))}" style="--n:${n}">
        <div class="sleeve">
          <span class="sleeve-disc" aria-hidden="true"></span>
          <div class="frame"><img src="${sm}" srcset="${sm} 600w, ${i.image_url} 1200w" sizes="(max-width: 860px) 76vw, 30vw" alt="" width="600" height="750" loading="lazy" decoding="async"></div>
          <span class="sleeve-side" aria-hidden="true">Track ${n + 1}</span>
        </div>
        <h3><span>${escapeHtml(i.name)}</span><span class="price">${price(i.price)}</span></h3>
        <p>${escapeHtml(i.description)}</p>
      </a>`;
    }).join('');
    if (!live && note) {
      note.textContent = 'Sample dishes while the live menu is offline. Prices are placeholders.';
      note.hidden = false;
    }
  }
  load();
})();
