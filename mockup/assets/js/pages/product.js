/* SORREL — Product detail behaviour
   The page ships with the Waxed Field Jacket as static markup. If ?id=<product>
   is present, the bindings below re-skin it from the mock catalogue so every
   product card in the mockup leads somewhere real. */
(function () {
  const S = window.SORREL;
  const { $, $$ } = S;
  const id = new URLSearchParams(location.search).get('id') || 'waxed-field-jacket';
  const p = S.byId(id) || S.byId('waxed-field-jacket');

  const state = { color: p.colors[0], size: p.sizes.length === 1 ? p.sizes[0] : null, qty: 1, image: 0 };
  // A believable low-stock size for the demo
  const lowStock = p.sizes.filter((s) => !p.soldOut.includes(s))[2];

  /* ---- Bind catalogue data into the static markup -------------------------- */
  const bind = (key, fn) => $$(`[data-bind="${key}"]`).forEach(fn);
  const gender = { women: 'Women', men: 'Men', unisex: 'Unisex' }[p.gender];
  document.title = `${p.name} — Sorrel`;
  bind('name', (el) => (el.textContent = p.name));
  bind('category', (el) => (el.textContent = S.catLabel(p.category, p.gender)));
  bind('price', (el) => (el.innerHTML = S.tpl.price(p)));
  bind('priceText', (el) => (el.textContent = S.money(p.price)));
  bind('rating', (el) => (el.textContent = p.rating));
  bind('reviews', (el) => (el.textContent = p.reviews));
  bind('stars', (el) => el.style.setProperty('--v', p.rating));
  bind('badge', (el) => (el.innerHTML = S.tpl.badge(p)));
  bind('genderLink', (el) => {
    el.textContent = gender;
    el.href = `shop.html?gender=${p.gender}`;
  });
  bind('categoryLink', (el) => {
    el.textContent = S.catLabel(p.category, p.gender);
    el.href = S.catUrl(p.category, p.gender);
  });
  $$('[data-wish]', $('.pdp')).forEach((b) => {
    b.dataset.wish = p.id;
    b.setAttribute('aria-pressed', S.wish.has(p.id));
  });
  $('[data-related]').innerHTML = S.pick(`related:${p.id}`, 8).map((x) => S.tpl.productCard(x)).join('');
  $('[data-buybar-img]').src = p.thumb;

  /* ---- Gallery ------------------------------------------------------------- */
  const main = $('[data-main]');
  const thumbs = $('[data-thumbs]');
  thumbs.innerHTML = p.gallery
    .map((src, i) => `<button class="pdp__thumb" role="tab" aria-selected="${i === 0}" aria-label="Image ${i + 1} of ${p.gallery.length}" data-thumb="${i}"><img src="${src.replace('w=1200&h=1500', 'w=160&h=200')}" alt=""></button>`)
    .join('');
  $('[data-total]').textContent = p.gallery.length;
  main.src = p.gallery[0];
  main.alt = `${p.name} in ${S.colors[state.color].name}`;

  const show = (i) => {
    state.image = (i + p.gallery.length) % p.gallery.length;
    main.classList.add('is-swapping');
    setTimeout(() => {
      main.src = p.gallery[state.image];
      main.onload = () => main.classList.remove('is-swapping');
      setTimeout(() => main.classList.remove('is-swapping'), 400);
    }, 140);
    $$('[data-thumb]').forEach((t) => t.setAttribute('aria-selected', Number(t.dataset.thumb) === state.image));
    $('[data-index]').textContent = state.image + 1;
  };
  thumbs.addEventListener('click', (e) => {
    const t = e.target.closest('[data-thumb]');
    if (t) show(Number(t.dataset.thumb));
  });
  $$('[data-step]').forEach((b) => b.addEventListener('click', () => show(state.image + Number(b.dataset.step))));
  $('[data-stage]').addEventListener('click', () => S.open('zoom'));
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-open="zoom"], [data-stage]')) $('[data-zoom-img]').src = p.gallery[state.image].replace('w=1200&h=1500', 'w=1800&h=2250');
    if (e.target.matches('[data-zoom-img]')) S.close();
  });

  /* ---- Options ------------------------------------------------------------- */
  const colors = $('[data-colors]');
  const sizes = $('[data-sizes]');
  const renderOptions = () => {
    colors.innerHTML = p.colors
      .map((c) => `<button type="button" class="swatch" role="radio" aria-checked="${c === state.color}" aria-label="${S.colors[c].name}" data-color="${c}" data-tip="${S.colors[c].name}" style="--sw:${S.colors[c].hex}"></button>`)
      .join('');
    sizes.innerHTML = p.sizes
      .map((s) => {
        const out = p.soldOut.includes(s);
        return `<button type="button" class="size${out ? ' is-unavailable' : ''}" role="radio" aria-checked="${s === state.size}" data-size="${s}" ${out ? `data-tip="Sold out — notify me" aria-label="${s}, sold out"` : ''}>${s}</button>`;
      })
      .join('');
    $('[data-color-name]').textContent = S.colors[state.color].name;
    $('[data-size-name]').textContent = state.size || 'Select a size';
    $('[data-size-name]').classList.toggle('muted', !state.size);
    $('[data-buybar-variant]').textContent = S.colors[state.color].name + (state.size ? ` · ${state.size}` : '');
    $('[data-add-price]').textContent = S.money(p.price * state.qty);
    const stock = $('[data-stock]');
    stock.hidden = !(state.size && state.size === lowStock);
    $('[data-buybar-size]').innerHTML =
      (p.sizes.length > 1 ? '<option value="">Select size</option>' : '') + p.sizes.map((s) => `<option value="${s}" ${p.soldOut.includes(s) ? 'disabled' : ''} ${s === state.size ? 'selected' : ''}>${s}${p.soldOut.includes(s) ? ' — sold out' : ''}</option>`).join('');
  };

  colors.addEventListener('click', (e) => {
    const b = e.target.closest('[data-color]');
    if (!b) return;
    state.color = b.dataset.color;
    renderOptions();
  });
  sizes.addEventListener('click', (e) => {
    const b = e.target.closest('[data-size]');
    if (!b) return;
    if (p.soldOut.includes(b.dataset.size)) {
      S.toast(`We’ll email you when size <strong>${b.dataset.size}</strong> is back.`);
      return;
    }
    state.size = b.dataset.size;
    $('[data-size-error]').classList.remove('is-visible');
    renderOptions();
  });
  $('[data-qty-input]').addEventListener('change', (e) => {
    state.qty = Number(e.target.value) || 1;
    renderOptions();
  });
  $('[data-buybar-size]').addEventListener('change', (e) => {
    state.size = e.target.value || null;
    renderOptions();
  });

  /* ---- Add to bag ---------------------------------------------------------- */
  const add = (btn) => {
    if (p.isSoldOut) return S.toast('This piece is sold out — we’ll let you know when it’s back.');
    if (!state.size) {
      $('[data-size-error]').classList.add('is-visible');
      $('.pdp__form').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    btn.classList.add('is-loading');
    setTimeout(() => {
      btn.classList.remove('is-loading');
      S.cart.add(p.id, state.color, state.size, state.qty);
      S.open('cart-drawer');
    }, 450);
  };
  $('[data-buy]').addEventListener('submit', (e) => {
    e.preventDefault();
    add($('[data-add]'));
  });
  $('[data-buybar-add]').addEventListener('click', (e) => add(e.currentTarget));
  if (p.isSoldOut) {
    $('[data-add]').textContent = 'Sold out — notify me';
    $('[data-add]').classList.add('btn--secondary');
  }

  /* ---- Sticky buy bar: show once the main CTA has scrolled away ------------- */
  const bar = $('[data-buybar]');
  new IntersectionObserver(
    ([entry]) => {
      const past = !entry.isIntersecting && entry.boundingClientRect.top < 0;
      bar.classList.toggle('is-visible', past);
      bar.setAttribute('aria-hidden', !past);
    },
    { threshold: 0 }
  ).observe($('.pdp__buy'));

  /* ---- Size guide: in ↔ cm -------------------------------------------------- */
  const toCm = (txt) => txt.replace(/[\d.]+/g, (n) => Math.round(parseFloat(n) * 2.54));
  $('[data-units]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-unit]');
    if (!b) return;
    $$('[data-unit]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    $$('[data-size-table] [data-in]').forEach((td) => (td.textContent = b.dataset.unit === 'cm' ? toCm(td.dataset.in) : td.dataset.in));
  });

  $('[data-share]').addEventListener('click', () => S.toast('Link copied to clipboard'));

  renderOptions();
})();
