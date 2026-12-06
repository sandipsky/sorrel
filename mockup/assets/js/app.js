/* SORREL — Shared behaviour
   State (cart, wishlist, promo) lives in localStorage so the flow works across
   pages: add to bag → drawer → cart → checkout → confirmation.
   In React this file becomes: a cart store, a wishlist store, an <Overlay> primitive
   and a handful of small hooks. */
(function () {
  const S = window.SORREL;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  S.$ = $;
  S.$$ = $$;

  /* ---- Storage ----------------------------------------------------------- */

  const KEY = { cart: 'sorrel.cart.v1', wish: 'sorrel.wish.v1', promo: 'sorrel.promo.v1', order: 'sorrel.order.v1' };
  // Mockup helper: append ?reset=1 to any page to restore the demo bag and wishlist.
  if (new URLSearchParams(location.search).get('reset')) {
    try {
      Object.values(KEY).forEach((k) => localStorage.removeItem(k));
    } catch (e) {}
  }
  const read = (k, fallback) => {
    try {
      const v = JSON.parse(localStorage.getItem(k));
      return v === null || v === undefined ? fallback : v;
    } catch (e) {
      return fallback;
    }
  };
  const write = (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  };
  const emit = (name) => document.dispatchEvent(new CustomEvent(name));
  S.storage = { read, write, KEY };

  /* ---- Cart store -------------------------------------------------------- */

  // First visit: seed the bag so cart / checkout screens are never blank in the mockup.
  const SEED = [
    { id: 'everyday-organic-tee', color: 'white', size: 'M', qty: 1 },
    { id: 'tapered-utility-trouser', color: 'khaki', size: '32', qty: 1 },
  ];
  const keyOf = (l) => `${l.id}|${l.color}|${l.size}`;

  S.cart = {
    items() {
      const c = read(KEY.cart, null);
      if (c === null) {
        write(KEY.cart, SEED);
        return SEED.slice();
      }
      return c.filter((l) => S.byId(l.id));
    },
    save(items) {
      write(KEY.cart, items);
      emit('cart:change');
    },
    add(id, color, size, qty = 1) {
      const items = this.items();
      const p = S.byId(id);
      const line = { id, color: color || p.colors[0], size: size || p.sizes[0], qty };
      const found = items.find((l) => keyOf(l) === keyOf(line));
      if (found) found.qty = Math.min(found.qty + qty, 10);
      else items.unshift(line);
      this.save(items);
    },
    step(key, delta) {
      const items = this.items();
      const l = items.find((x) => keyOf(x) === key);
      if (!l) return;
      l.qty = Math.max(1, Math.min(10, l.qty + delta));
      this.save(items);
    },
    remove(key) {
      this.save(this.items().filter((l) => keyOf(l) !== key));
    },
    clear() {
      this.save([]);
    },
    count() {
      return this.items().reduce((n, l) => n + l.qty, 0);
    },
    promo() {
      return read(KEY.promo, null);
    },
    setPromo(code) {
      write(KEY.promo, code);
      emit('cart:change');
    },
    totals(method = 'standard') {
      const items = this.items();
      const subtotal = items.reduce((n, l) => n + S.byId(l.id).price * l.qty, 0);
      const code = this.promo();
      const discount = code && S.config.promo[code] ? Math.round(subtotal * S.config.promo[code] * 100) / 100 : 0;
      const net = subtotal - discount;
      let shipping = S.config.shipping[method] || 0;
      if (method === 'standard' && subtotal >= S.config.freeShippingThreshold) shipping = 0;
      if (!items.length) shipping = 0;
      const tax = Math.round(net * S.config.taxRate * 100) / 100;
      return { subtotal, discount, code, shipping, tax, total: Math.round((net + shipping + tax) * 100) / 100, count: this.count() };
    },
  };

  /* ---- Wishlist store ---------------------------------------------------- */

  S.wish = {
    ids() {
      return read(KEY.wish, ['belted-wool-trench', 'woven-handle-bag', 'shawl-collar-pullover']);
    },
    has(id) {
      return this.ids().includes(id);
    },
    toggle(id) {
      const ids = this.ids();
      const i = ids.indexOf(id);
      if (i > -1) ids.splice(i, 1);
      else ids.unshift(id);
      write(KEY.wish, ids);
      emit('wish:change');
      return i === -1;
    },
  };

  /* ---- Toast ------------------------------------------------------------- */

  S.toast = (html, ms = 3200) => {
    const region = $('[data-toasts]');
    if (!region) return;
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = html;
    region.append(t);
    setTimeout(() => {
      t.classList.add('is-leaving');
      t.addEventListener('animationend', () => t.remove(), { once: true });
    }, ms);
  };

  /* ---- Overlays (drawer / modal / search) -------------------------------- */

  let lastFocus = null;
  const focusable = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

  S.open = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    $$('.drawer.is-open, .modal.is-open, .search.is-open').forEach((o) => o.classList.remove('is-open'));
    lastFocus = document.activeElement;
    el.classList.add('is-open');
    document.body.classList.add('is-locked');
    const target = $('[data-autofocus]', el) || $('input:not([type=hidden])', el) || $(focusable, el);
    setTimeout(() => target && target.focus({ preventScroll: true }), 60);
  };
  S.close = (el) => {
    const open = el || $('.drawer.is-open, .modal.is-open, .search.is-open');
    if (!open) return;
    open.classList.remove('is-open');
    document.body.classList.remove('is-locked');
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  };

  document.addEventListener('keydown', (e) => {
    const open = $('.drawer.is-open, .modal.is-open, .search.is-open');
    if (!open) return;
    if (e.key === 'Escape') S.close(open);
    if (e.key === 'Tab') {
      // keep focus inside the open overlay
      const f = $$(focusable, open).filter((n) => n.offsetParent !== null);
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  /* ---- Rendering: counts, cart drawer, product slots --------------------- */

  const renderCounts = () => {
    const n = S.cart.count();
    $$('[data-cart-count]').forEach((el) => {
      el.textContent = n || '';
      el.dataset.count = n;
    });
    $$('[data-cart-count-text]').forEach((el) => (el.textContent = n ? `(${n})` : ''));
    const w = S.wish.ids().length;
    $$('[data-wish-count]').forEach((el) => {
      el.textContent = w || '';
      el.dataset.count = w;
    });
  };

  const upsellFor = (items) => {
    const inBag = items.map((l) => l.id);
    return ['washed-twill-cap', 'everyday-organic-tee', 'canvas-daypack'].map(S.byId).find((p) => !inBag.includes(p.id));
  };

  const renderCartDrawer = () => {
    const body = $('[data-cart-body]');
    if (!body) return;
    const items = S.cart.items();
    const t = S.cart.totals();
    const meter = $('[data-ship-meter]');
    const foot = $('[data-cart-foot]');
    if (!items.length) {
      meter.classList.add('hide');
      foot.classList.add('hide');
      body.innerHTML = S.tpl.cartEmpty();
      return;
    }
    meter.classList.remove('hide');
    foot.classList.remove('hide');
    meter.innerHTML = S.tpl.shipMeter(t.subtotal);
    const up = upsellFor(items);
    body.innerHTML =
      `<div>${items.map((l) => S.tpl.lineItem(l)).join('')}</div>` +
      (up
        ? `<div class="cart-upsell">
            <h3 class="label">Pairs well with</h3>
            <div class="cart-upsell__item">
              <a class="media media--4x5" href="${up.url}"><img src="${up.thumb}" alt=""></a>
              <div><a class="line-item__name" href="${up.url}">${up.name}</a><p class="muted">${S.money(up.price)}</p></div>
              <button class="btn btn--secondary btn--sm" data-quick-add="${up.id}" data-size="${up.sizes.find((s) => !up.soldOut.includes(s))}" data-stay>Add</button>
            </div>
          </div>`
        : '');
    foot.innerHTML = `
      <div class="cart-foot__total"><span>Subtotal</span><span class="num">${S.money(t.subtotal)}</span></div>
      <p class="cart-foot__note">Shipping and taxes calculated at checkout.</p>
      <a class="btn btn--lg btn--block" href="checkout.html">${S.icon('lock')} Checkout · ${S.money(t.subtotal)}</a>
      <div class="cart-foot__links"><a class="link-arrow" href="cart.html">View bag</a></div>`;
  };

  /* <div data-products="new|best|sale|all|ids:a,b|category:Knitwear|gender:women|related:<id>" data-limit="4"> */
  S.pick = (spec = 'all', limit) => {
    const [kind, arg] = spec.split(':');
    let list = S.products.slice();
    if (kind === 'new') list = list.filter((p) => p.badge === 'New').concat(list.filter((p) => p.badge !== 'New' && !p.isSoldOut));
    if (kind === 'best') list = list.slice().sort((a, b) => b.reviews - a.reviews);
    if (kind === 'sale') list = list.filter((p) => p.compareAt);
    if (kind === 'ids') list = arg.split(',').map(S.byId).filter(Boolean);
    if (kind === 'category') list = list.filter((p) => p.category === arg);
    if (kind === 'gender') list = list.filter((p) => p.gender === arg || p.gender === 'unisex');
    if (kind === 'related') {
      const p = S.byId(arg);
      list = list.filter((x) => x.id !== arg && !x.isSoldOut).sort((a, b) => (b.category === p.category) - (a.category === p.category) || (b.gender === p.gender) - (a.gender === p.gender));
    }
    return limit ? list.slice(0, limit) : list;
  };

  const renderProductSlots = (root = document) => {
    $$('[data-products]', root).forEach((el) => {
      const list = S.pick(el.dataset.products, Number(el.dataset.limit) || undefined);
      el.innerHTML = list.map((p) => S.tpl.productCard(p, { compact: el.hasAttribute('data-compact') })).join('');
    });
  };
  S.renderProductSlots = renderProductSlots;

  /* ---- Search (live filter over the mock catalogue) ----------------------- */

  const renderSearch = (q = '') => {
    const out = $('[data-search-results]');
    if (!out) return;
    const term = q.trim().toLowerCase();
    const list = term ? S.products.filter((p) => `${p.name} ${p.category} ${p.gender}`.toLowerCase().includes(term)).slice(0, 4) : S.pick('best', 4);
    $('[data-search-label]').textContent = term ? `${list.length} result${list.length === 1 ? '' : 's'} for “${q.trim()}”` : 'Popular right now';
    out.innerHTML = list.map((p) => S.tpl.productCard(p, { compact: true })).join('');
    out.classList.toggle('hide', !list.length);
    $('[data-search-empty]').classList.toggle('hide', !!list.length);
  };

  /* ---- Global click delegation ------------------------------------------- */

  document.addEventListener('click', (e) => {
    const t = e.target;

    const opener = t.closest('[data-open]');
    if (opener) {
      e.preventDefault();
      S.open(opener.dataset.open);
      return;
    }
    const closer = t.closest('[data-close]');
    if (closer) {
      e.preventDefault();
      S.close(closer.closest('.drawer, .modal, .search'));
      return;
    }

    const wish = t.closest('[data-wish]');
    if (wish) {
      e.preventDefault();
      const on = S.wish.toggle(wish.dataset.wish);
      const p = S.byId(wish.dataset.wish);
      S.toast(on ? `Saved <strong>${p.name}</strong> · <a href="wishlist.html">View wishlist</a>` : `Removed from wishlist`);
      return;
    }

    const quick = t.closest('[data-quick-add]');
    if (quick && !quick.disabled) {
      e.preventDefault();
      S.cart.add(quick.dataset.quickAdd, quick.dataset.color, quick.dataset.size);
      if (!quick.hasAttribute('data-stay')) S.open('cart-drawer');
      return;
    }

    const step = t.closest('[data-qty][data-key]');
    if (step) {
      S.cart.step(step.dataset.key, Number(step.dataset.qty));
      return;
    }
    const rm = t.closest('[data-remove]');
    if (rm) {
      S.cart.remove(rm.dataset.remove);
      return;
    }

    const railBtn = t.closest('[data-rail]');
    if (railBtn) {
      const rail = $(railBtn.dataset.rail);
      const card = rail && rail.firstElementChild;
      if (card) rail.scrollBy({ left: (card.getBoundingClientRect().width + 24) * Number(railBtn.dataset.dir || 1) * 2, behavior: 'smooth' });
      return;
    }

    const tab = t.closest('[data-tab]');
    if (tab) {
      const group = tab.closest('[data-tabs]');
      const scope = group.dataset.tabs ? $(group.dataset.tabs) || document : document;
      $$('[data-tab]', group).forEach((b) => b.setAttribute('aria-selected', b === tab));
      $$('[data-tab-panel]', scope).forEach((p) => (p.hidden = p.dataset.tabPanel !== tab.dataset.tab));
      group.dispatchEvent(new CustomEvent('tab:change', { detail: tab.dataset.tab, bubbles: true }));
      return;
    }

    const pw = t.closest('[data-toggle-password]');
    if (pw) {
      const input = $('input', pw.closest('.input-wrap'));
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      pw.innerHTML = S.icon(show ? 'eye-off' : 'eye');
      pw.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      return;
    }

    // Generic stepper not tied to a cart line (PDP)
    const free = t.closest('.qty [data-qty]:not([data-key])');
    if (free) {
      const input = $('input', free.closest('.qty'));
      input.value = Math.max(1, Math.min(10, Number(input.value) + Number(free.dataset.qty)));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });

  /* Promo code — shared by cart page and checkout */
  document.addEventListener('submit', (e) => {
    const form = e.target.closest('[data-promo-form]');
    if (!form) return;
    e.preventDefault();
    const code = form.code.value.trim().toUpperCase();
    if (S.config.promo[code]) {
      S.cart.setPromo(code);
      S.toast(`Code <strong>${code}</strong> applied`);
    } else {
      form.classList.add('is-invalid');
      form.code.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-promo-remove]')) S.cart.setPromo(null);
  });

  /* Demo forms: validate required fields, then show the success message instead of submitting */
  document.addEventListener('submit', (e) => {
    const form = e.target.closest('[data-demo-form]');
    if (!form) return;
    e.preventDefault();
    if (!S.validate(form)) return;
    S.toast(form.dataset.demoForm || 'Saved');
    if (form.dataset.reset !== 'false') form.reset();
  });

  S.validate = (form) => {
    let ok = true;
    $$('.field', form).forEach((f) => {
      const input = $('input, select, textarea', f);
      if (!input || input.closest('[hidden]')) return;
      const bad = !input.checkValidity();
      f.classList.toggle('is-invalid', bad);
      if (bad && ok) {
        input.focus();
        ok = false;
      }
    });
    return ok && form.checkValidity();
  };
  document.addEventListener('input', (e) => {
    const f = e.target.closest('.field.is-invalid');
    if (f && e.target.checkValidity()) f.classList.remove('is-invalid');
    if (e.target.matches('[data-search-input]')) renderSearch(e.target.value);
  });

  /* ---- Announcement rotation --------------------------------------------- */

  const msgs = $$('.announce__msgs p');
  if (msgs.length > 1) {
    let i = 0;
    setInterval(() => {
      const cur = msgs[i];
      i = (i + 1) % msgs.length;
      cur.classList.add('is-leaving');
      cur.classList.remove('is-active');
      msgs[i].classList.add('is-active');
      setTimeout(() => cur.classList.remove('is-leaving'), 600);
    }, 4500);
  }

  /* ---- Wire up ----------------------------------------------------------- */

  document.addEventListener('cart:change', () => {
    renderCounts();
    renderCartDrawer();
  });
  document.addEventListener('wish:change', () => {
    renderCounts();
    $$('[data-wish]').forEach((b) => b.setAttribute('aria-pressed', S.wish.has(b.dataset.wish)));
  });

  renderProductSlots();
  renderCounts();
  renderCartDrawer();
  renderSearch();

  // ?open=cart deep-link, handy when reviewing the mockup
  const params = new URLSearchParams(location.search);
  if (params.get('open')) setTimeout(() => S.open(params.get('open') === 'cart' ? 'cart-drawer' : params.get('open')), 200);
})();
