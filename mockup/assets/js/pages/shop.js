/* SORREL — Product listing behaviour
   Filtering and sorting run client-side over the mock catalogue.
   In production this state lives in the URL (?gender=women&size=M&sort=price-asc)
   and the server returns the filtered page — see docs/REQUIREMENTS.md § PLP. */
(function () {
  const S = window.SORREL;
  const { $, $$ } = S;
  const params = new URLSearchParams(location.search);
  const PAGE = 12;

  const state = {
    category: params.get('category'),
    gender: new Set(params.get('gender') ? [params.get('gender')] : []),
    size: new Set(),
    price: new Set(),
    sale: params.get('sale') === '1',
    stock: false,
    q: (params.get('q') || '').trim(),
    sort: params.get('sort') || 'featured',
    limit: PAGE,
    cols: 3,
  };

  const plp = $('[data-plp]');
  const grid = $('[data-grid]');
  const form = $('[data-filters]');
  const desktop = () => window.matchMedia('(min-width: 1025px)').matches;


  /* ---- Matching ------------------------------------------------------------ */
  const inPrice = (p, r) => {
    const [a, b] = r.split('-').map(Number);
    return p.price >= a && p.price < b;
  };
  const matches = (p, s = state) =>
    (!s.category || p.category === s.category) &&
    (!s.gender.size || s.gender.has(p.gender)) &&
    (!s.size.size || p.sizes.some((z) => s.size.has(z) && !p.soldOut.includes(z))) &&
    (!s.price.size || [...s.price].some((r) => inPrice(p, r))) &&
    (!s.sale || !!p.compareAt) &&
    (!s.stock || !p.isSoldOut) &&
    (!s.q || `${p.name} ${p.category}`.toLowerCase().includes(s.q.toLowerCase()));

  const sorters = {
    featured: () => 0,
    new: (a, b) => (b.badge === 'New') - (a.badge === 'New'),
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    rating: (a, b) => b.rating - a.rating,
  };

  const activeFilters = () => {
    const out = [];
    state.gender.forEach((v) => out.push(['gender', v, v[0].toUpperCase() + v.slice(1)]));
    state.size.forEach((v) => out.push(['size', v, `Size ${v}`]));
    state.price.forEach((v) => {
      const [a, b] = v.split('-');
      out.push(['price', v, b === '9999' ? `$${a}+` : a === '0' ? `Under $${b}` : `$${a} – $${b}`]);
    });
    if (state.sale) out.push(['sale', '1', 'On sale']);
    if (state.stock) out.push(['stock', '1', 'In stock']);
    if (state.q) out.push(['q', state.q, `“${state.q}”`]);
    return out;
  };

  const promoTile = () => `<a class="promo-tile on-dark" href="shop.html?category=Knitwear">
      <div class="promo-tile__body">
        <div><span class="eyebrow">The Knit Shop</span><h2 class="h2">Wool for the <em>cold</em> months</h2><p>Merino and lambswool, knitted in Porto. Free repairs for life.</p></div>
        <span class="link-arrow" style="align-self:flex-start">Shop knitwear ${S.icon('arrow-right')}</span>
      </div>
      <div class="media"><img src="${S.img(S.editorial.knitRail, 700, 900)}" alt="" loading="lazy"></div>
    </a>`;

  /* ---- Render -------------------------------------------------------------- */
  const render = () => {
    const list = S.products.filter((p) => matches(p)).sort(sorters[state.sort] || sorters.featured);
    const filters = activeFilters();
    const shown = list.slice(0, state.limit);
    const cards = shown.map((p) => S.tpl.productCard(p, { lazy: false }));

    // Editorial tile: only on the unfiltered, default view
    const pristine = !filters.length && !state.category && state.sort === 'featured';
    const cols = desktop() ? state.cols : 3;
    if (pristine && cards.length > 6 && cols > 2) cards.splice(cols === 4 ? 6 : 4, 0, promoTile());

    grid.innerHTML = cards.join('');
    grid.style.setProperty('--cols', state.cols);
    grid.classList.toggle('hide', !list.length);
    $('[data-empty]').classList.toggle('hide', !!list.length);

    // Counts
    $$('[data-result-count]').forEach((el) => (el.textContent = list.length));
    $('[data-total]').textContent = list.length;
    $('[data-shown]').textContent = shown.length;
    $('[data-more-bar]').style.setProperty('--p', `${list.length ? (shown.length / list.length) * 100 : 0}%`);
    $('[data-more]').classList.toggle('hide', !list.length);
    $('[data-load-more]').classList.toggle('hide', shown.length >= list.length);

    // Title, breadcrumb
    const g = state.gender.size === 1 ? [...state.gender][0] : null;
    const gLabel = g ? { women: 'Women', men: 'Men', unisex: 'Unisex' }[g] : null;
    let title = 'All clothing';
    if (state.q) title = `Results for “${state.q}”`;
    else if (state.sale && !state.category) title = 'Sale';
    else if (state.category && gLabel) title = `${gLabel}’s ${S.catLabel(state.category, g).toLowerCase()}`;
    else if (state.category) title = S.catLabel(state.category, g);
    else if (gLabel) title = gLabel;
    $('[data-title]').textContent = title;
    document.title = `${title} — Sorrel`;
    const crumbs = [['Home', 'index.html']];
    if (gLabel) crumbs.push([gLabel, `shop.html?gender=${g}`]);
    crumbs.push([(state.category && S.catLabel(state.category, g)) || (state.sale ? 'Sale' : gLabel ? 'All' : 'Shop all')]);
    $('[data-crumbs]').innerHTML = crumbs.map(([t, h], i) => (i < crumbs.length - 1 ? `<li><a href="${h}">${t}</a></li>` : `<li><span aria-current="page">${t}</span></li>`)).join('');

    // Category chips (counts respect every filter except category)
    const base = S.products.filter((p) => matches(p, Object.assign({}, state, { category: null })));
    $('[data-cats]').innerHTML =
      `<button class="chip" data-cat="" aria-current="${!state.category}">All <sup class="num">${base.length}</sup></button>` +
      S.categories
        .map((c) => [c, base.filter((p) => p.category === c).length])
        .filter(([, n]) => n)
        .map(([c, n]) => `<button class="chip" data-cat="${c}" aria-current="${state.category === c}">${S.catLabel(c, g)} <sup class="num">${n}</sup></button>`)
        .join('');

    // Facet counts
    $$('[data-n]').forEach((el) => {
      const [k, v] = el.dataset.n.split(':');
      const scope = S.products.filter((p) => !state.category || p.category === state.category);
      el.textContent = scope.filter((p) => (k === 'gender' ? p.gender === v : inPrice(p, v))).length;
    });

    // Active filter chips
    $('[data-active]').innerHTML = filters.length
      ? filters.map(([k, v, label]) => `<button class="chip chip--sm" data-drop="${k}:${v}" aria-label="Remove filter ${label}">${label} ${S.icon('close')}</button>`).join('') + '<button class="toolbar__clear" data-clear>Clear all</button>'
      : '';
    const badge = $('[data-active-count]');
    badge.hidden = !filters.length;
    badge.textContent = filters.length;

    // Keep the form controls in sync with state
    $$('input', form).forEach((i) => {
      const v = state[i.name];
      i.checked = v instanceof Set ? v.has(i.value) : !!v;
    });
    $('[data-sort]').value = state.sort;
    $$('[data-cols]').forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.cols) === state.cols));
  };

  /* ---- Events -------------------------------------------------------------- */
  form.addEventListener('change', (e) => {
    const i = e.target;
    if (state[i.name] instanceof Set) i.checked ? state[i.name].add(i.value) : state[i.name].delete(i.value);
    else state[i.name] = i.checked;
    state.limit = PAGE;
    render();
  });
  $('[data-sort]').addEventListener('change', (e) => {
    state.sort = e.target.value;
    render();
  });

  const clearAll = () => {
    ['gender', 'size', 'price'].forEach((k) => state[k].clear());
    state.sale = state.stock = false;
    state.q = '';
    state.limit = PAGE;
    render();
  };

  const toggleFilters = () => {
    if (desktop()) {
      const collapsed = plp.classList.toggle('is-collapsed');
      state.cols = collapsed ? 4 : 3;
      $$('[data-toggle-filters][aria-expanded]').forEach((b) => b.setAttribute('aria-expanded', !collapsed));
      $('[data-filter-toggle-label]').textContent = collapsed ? 'Show filters' : 'Hide filters';
      render();
    } else {
      const open = plp.classList.toggle('is-open');
      document.body.classList.toggle('is-locked', open);
    }
  };

  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('[data-toggle-filters]')) return toggleFilters();
    if (t.closest('[data-clear]')) return clearAll();
    if (t.closest('[data-load-more]')) {
      state.limit += PAGE;
      return render();
    }
    const cat = t.closest('[data-cat]');
    if (cat) {
      state.category = cat.dataset.cat || null;
      state.limit = PAGE;
      return render();
    }
    const drop = t.closest('[data-drop]');
    if (drop) {
      const [k, v] = drop.dataset.drop.split(':');
      if (state[k] instanceof Set) state[k].delete(v);
      else if (k === 'q') state.q = '';
      else state[k] = false;
      return render();
    }
    const cols = t.closest('[data-cols]');
    if (cols) {
      state.cols = Number(cols.dataset.cols);
      render();
    }
  });

  const syncLabel = () => {
    if (!desktop()) $('[data-filter-toggle-label]').textContent = 'Filters';
    else $('[data-filter-toggle-label]').textContent = plp.classList.contains('is-collapsed') ? 'Show filters' : 'Hide filters';
  };
  window.addEventListener('resize', syncLabel);
  syncLabel();
  render();
})();
