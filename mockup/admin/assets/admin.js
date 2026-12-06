/* SORREL ADMIN — shared shell, mock data and list behaviour
   Loaded after the storefront's icons.js, data.js, layout.js and app.js, so it
   reuses the same catalogue (S.products), icons, toasts, modals and tabs. */
(function () {
  const S = window.SORREL;
  const { $, $$, icon, money } = S;
  const page = document.body.dataset.admin || '';
  const A = (S.admin = {});

  /* ---- Mock data ----------------------------------------------------------- */

  A.customers = [
    ['Maya Lindqvist', 'maya.lindqvist@example.com', 'Portland, OR', 7, 1284, 'Mar 2024'],
    ['Hannah Rowe', 'hannah.rowe@example.com', 'Seattle, WA', 4, 642, 'Jun 2024'],
    ['James Okafor', 'james.okafor@example.com', 'Austin, TX', 3, 418, 'Sep 2024'],
    ['Priya Shah', 'priya.shah@example.com', 'Chicago, IL', 5, 903, 'Jan 2025'],
    ['Daniel Kim', 'daniel.kim@example.com', 'Brooklyn, NY', 2, 316, 'Feb 2025'],
    ['Sofia Marchetti', 'sofia.marchetti@example.com', 'Denver, CO', 1, 189, 'Nov 2026'],
    ['Tom Becker', 'tom.becker@example.com', 'Boise, ID', 6, 1107, 'Aug 2023'],
    ['Aiko Tanaka', 'aiko.tanaka@example.com', 'San Jose, CA', 2, 254, 'Oct 2026'],
    ['Lucas Moreau', 'lucas.moreau@example.com', 'Minneapolis, MN', 1, 96, 'Dec 2026'],
    ['Grace Adeyemi', 'grace.adeyemi@example.com', 'Atlanta, GA', 3, 527, 'May 2025'],
  ].map(([name, email, city, orders, spent, since], id) => ({ id, name, email, city, orders, spent, since, initials: name.split(' ').map((w) => w[0]).join('') }));

  // number, date, customer index, [product id, qty][], payment, fulfilment, shipping method
  A.orders = [
    [48231, '6 Dec, 13:42', 0, [['everyday-organic-tee', 1], ['tapered-utility-trouser', 1]], 'paid', 'unfulfilled', 'Standard'],
    [48230, '6 Dec, 12:10', 5, [['waxed-field-jacket', 1]], 'paid', 'unfulfilled', 'Express'],
    [48229, '6 Dec, 09:55', 3, [['belted-wool-trench', 1], ['merino-crew-sweater', 1]], 'paid', 'unfulfilled', 'Standard'],
    [48228, '5 Dec, 21:03', 8, [['tapered-utility-trouser', 1]], 'pending', 'unfulfilled', 'Standard'],
    [48227, '5 Dec, 18:31', 1, [['pleated-midi-skirt', 1], ['garment-dyed-tee', 2]], 'paid', 'shipped', 'Standard'],
    [48226, '5 Dec, 16:47', 6, [['camden-wool-blazer', 1], ['washed-poplin-shirt', 2]], 'paid', 'shipped', 'Express'],
    [48225, '5 Dec, 11:20', 9, [['canvas-daypack', 1]], 'paid', 'shipped', 'Pickup'],
    [48224, '4 Dec, 19:12', 2, [['straight-leg-jean', 1], ['loopback-sweatshirt', 1]], 'paid', 'delivered', 'Standard'],
    [48223, '4 Dec, 15:02', 7, [['round-wire-sunglasses', 1]], 'failed', 'cancelled', 'Standard'],
    [48222, '4 Dec, 10:36', 4, [['harbour-bomber', 1]], 'paid', 'delivered', 'Standard'],
    [48221, '3 Dec, 20:44', 0, [['shawl-collar-pullover', 1]], 'refunded', 'returned', 'Standard'],
    [48220, '3 Dec, 14:18', 6, [['woven-handle-bag', 1], ['washed-twill-cap', 1]], 'paid', 'delivered', 'Express'],
    [48219, '3 Dec, 09:27', 3, [['denim-shirt-dress', 1]], 'paid', 'delivered', 'Standard'],
    [48218, '2 Dec, 17:51', 9, [['wrap-midi-skirt', 1], ['stripe-poplin-shirt', 1]], 'paid', 'delivered', 'Standard'],
  ].map(([number, date, c, lines, payment, fulfilment, method]) => {
    const items = lines.map(([id, qty]) => ({ p: S.byId(id), qty }));
    const subtotal = items.reduce((n, l) => n + l.p.price * l.qty, 0);
    const shipping = method === 'Express' ? 14 : method === 'Pickup' || subtotal >= 150 ? 0 : 6;
    const tax = Math.round(subtotal * 8) / 100;
    return { number, id: 'SR-' + number, date, customer: A.customers[c], items, count: items.reduce((n, l) => n + l.qty, 0), subtotal, shipping, tax, total: Math.round((subtotal + shipping + tax) * 100) / 100, payment, fulfilment, method, events: [] };
  });

  /* ---- Order state machine -------------------------------------------------
     An order has two independent statuses:
       payment     pending → paid → refunded        (or pending → failed)
       fulfilment  unfulfilled → shipped → delivered → returned   (or unfulfilled → cancelled)
     Each action below says when it is allowed (can), what it changes (apply)
     and what it writes to the timeline. Nothing else may change a status.
     In production these rules live on the server; the admin only asks. */

  A.actions = {
    pay: {
      label: 'Mark as paid', icon: 'check',
      hint: 'Use when a bank transfer or cash payment has been received.',
      can: (o) => o.payment === 'pending' && o.fulfilment === 'unfulfilled',
      apply: (o) => { o.payment = 'paid'; },
      event: () => ['Payment received', 'Marked as paid by staff'],
      toast: 'Order marked as paid. It is now ready to fulfil.',
    },
    ship: {
      label: 'Mark as shipped', icon: 'truck', confirm: 'ship-modal',
      hint: 'Pack the items, then add tracking to notify the customer.',
      can: (o) => o.payment === 'paid' && o.fulfilment === 'unfulfilled',
      apply: (o) => { o.fulfilment = 'shipped'; },
      event: (o, d) => ['Marked as shipped', `${d.carrier || 'Courier'} · tracking ${d.tracking || '1Z 84A 2F0 03'} — customer emailed`],
      toast: 'Order marked as shipped. Tracking email sent.',
    },
    deliver: {
      label: 'Mark as delivered', icon: 'check-circle',
      hint: 'Normally set by the courier’s tracking update. Use this if it didn’t arrive.',
      can: (o) => o.fulfilment === 'shipped',
      apply: (o) => { o.fulfilment = 'delivered'; },
      event: () => ['Delivered', 'Confirmed by staff'],
      toast: 'Order marked as delivered.',
    },
    receiveReturn: {
      label: 'Receive return', icon: 'returns',
      hint: 'Use when the returned parcel has arrived and been checked. Refund it as a second step.',
      can: (o) => o.fulfilment === 'delivered',
      apply: (o) => { o.fulfilment = 'returned'; },
      event: () => ['Return received', 'Items checked and put back into stock'],
      toast: 'Return received. Refund the customer when you are ready.',
    },
    refund: {
      label: 'Refund', icon: 'card', confirm: 'refund-modal',
      hint: 'Sends the money back to the original payment method.',
      can: (o) => o.payment === 'paid' && o.fulfilment !== 'shipped',
      apply: (o) => { o.payment = 'refunded'; if (o.fulfilment === 'unfulfilled') o.fulfilment = 'cancelled'; },
      event: (o) => [`Refunded ${money(o.total)}`, 'To the original payment method'],
      toast: 'Refund issued.',
    },
    cancel: {
      label: 'Cancel order', icon: 'x-circle', confirm: 'cancel-modal', quiet: true,
      hint: 'Stops the order before it ships and releases the stock.',
      can: (o) => o.fulfilment === 'unfulfilled' && (o.payment === 'pending' || o.payment === 'paid'),
      apply: (o) => { o.fulfilment = 'cancelled'; if (o.payment === 'paid') o.payment = 'refunded'; },
      event: (o, d, was) => ['Order cancelled', was.payment === 'paid' ? `Refunded ${money(o.total)} and stock released` : 'No payment was taken; stock released'],
      toast: 'Order cancelled.',
    },
  };

  const SAVE_KEY = 'sorrel.admin.orders.v1';
  const saved = (() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch (e) { return {}; } })();
  A.orders.forEach((o) => {
    o.initial = { payment: o.payment, fulfilment: o.fulfilment };
    Object.assign(o, saved[o.number] || {});
  });
  const persist = (o) => {
    saved[o.number] = { payment: o.payment, fulfilment: o.fulfilment, events: o.events };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(saved)); } catch (e) {}
  };
  A.allowed = (o) => Object.keys(A.actions).filter((k) => A.actions[k].can(o));
  A.run = (o, key, details = {}) => {
    const a = A.actions[key];
    if (!a.can(o)) return false;
    const was = { payment: o.payment, fulfilment: o.fulfilment };
    a.apply(o);
    const [title, detail] = a.event(o, details, was);
    o.events = [{ title, detail, time: 'Just now · Sam Keller' }, ...o.events];
    persist(o);
    return true;
  };
  A.resetOrder = (o) => {
    Object.assign(o, o.initial, { events: [] });
    delete saved[o.number];
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(saved)); } catch (e) {}
  };
  // What the order is waiting for, in words
  A.stage = (o) =>
    o.fulfilment === 'cancelled' ? ['Closed', o.payment === 'failed' ? 'The payment failed, so the order was cancelled automatically.' : 'This order was cancelled. Nothing more to do.']
    : o.fulfilment === 'returned' ? (o.payment === 'refunded' ? ['Closed', 'Returned and refunded. Nothing more to do.'] : ['Refund due', 'The return has arrived. Refund the customer to close the order.'])
    : o.payment === 'pending' ? ['Awaiting payment', 'Don’t ship until the payment arrives.']
    : o.payment === 'refunded' ? ['Closed', 'Refunded. Nothing more to do.']
    : o.fulfilment === 'unfulfilled' ? ['Ready to fulfil', 'Paid and waiting to be packed.']
    : o.fulfilment === 'shipped' ? ['In transit', 'With the courier. It moves to Delivered when tracking confirms it.']
    : ['Completed', 'Delivered. The customer has 30 days to return it.'];

  // Stock per product: deterministic, with a few low and empty ones
  A.stock = (p) => (p.isSoldOut ? 0 : ((p.id.length * 37 + p.price) % 60) + (p.badge === 'Low stock' ? 0 : 4) - (p.badge === 'Low stock' ? ((p.id.length * 37 + p.price) % 60) - 3 : 0));

  A.discounts = [
    ['WELCOME10', '10% off first order', 'Percentage', 'active', 412, '—', 'No end date'],
    ['FREESHIP', 'Free standard shipping', 'Free shipping', 'active', 96, '500', 'Ends 31 Dec 2026'],
    ['KNIT20', '20% off knitwear', 'Percentage', 'scheduled', 0, '—', 'Starts 12 Dec 2026'],
    ['VIP25', '$25 off orders over $200', 'Fixed amount', 'active', 38, '100', 'No end date'],
    ['AUTUMN15', '15% off the Autumn Edit', 'Percentage', 'expired', 1204, '—', 'Ended 30 Nov 2026'],
  ].map(([code, summary, type, status, used, limit, window]) => ({ code, summary, type, status, used, limit, window }));

  /* ---- Status pills ------------------------------------------------------- */

  const TONE = {
    paid: 'success', pending: 'warning', failed: 'danger', refunded: '',
    unfulfilled: 'warning', shipped: 'info', delivered: 'success', cancelled: '', returned: '',
    active: 'success', draft: '', scheduled: 'info', expired: '', archived: '',
  };
  A.pill = (key) => `<span class="status ${TONE[key] ? 'status--' + TONE[key] : ''}">${key[0].toUpperCase() + key.slice(1)}</span>`;
  A.avatar = (c, cls = '') => `<span class="adm-avatar ${cls}" aria-hidden="true">${c.initials}</span>`;

  /* ---- Shell: sidebar + top bar ------------------------------------------- */

  const NAV = [
    ['dashboard', 'index.html', 'home', 'Dashboard'],
    ['orders', 'orders.html', 'package', 'Orders', A.orders.filter((o) => o.fulfilment === 'unfulfilled' && o.payment === 'paid').length],
    ['products', 'products.html', 'hanger', 'Products'],
    ['customers', 'customers.html', 'user', 'Customers'],
    ['discounts', 'discounts.html', 'gift', 'Discounts'],
    ['content', 'content.html', 'edit', 'Content'],
    ['settings', 'settings.html', 'sliders', 'Settings'],
  ];
  const nav = $('[data-admin-nav]');
  if (nav)
    nav.innerHTML = `
      <a class="adm-side__brand" href="index.html"><span class="logo">Sorrel<i>.</i></span><span class="adm-side__tag">Admin</span></a>
      <nav class="adm-nav" aria-label="Admin">
        ${NAV.map(([key, href, ic, label, count]) => `<a href="${href}" ${page === key ? 'aria-current="page"' : ''}>${icon(ic)}<span>${label}</span>${count ? `<b class="num">${count}</b>` : ''}</a>`).join('')}
      </nav>
      <div class="adm-side__foot">
        <a href="../index.html" target="_blank" rel="noopener">${icon('store')}<span>View storefront</span>${icon('arrow-up-right', 'icon--sm')}</a>
        <a href="design-system.html">${icon('sparkle')}<span>Design system</span></a>
      </div>`;

  const top = $('[data-admin-top]');
  if (top)
    top.innerHTML = `
      <button class="icon-btn adm-top__burger" data-admin-menu aria-label="Open menu">${icon('menu')}</button>
      <label class="adm-search"><span class="visually-hidden">Search</span>${icon('search', 'icon--sm')}<input type="search" placeholder="Search orders, products, customers" data-admin-global></label>
      <div class="adm-top__tools">
        <button class="icon-btn" aria-label="Notifications, 3 unread" data-admin-notify>${icon('bell')}<span class="count">3</span></button>
        <a class="adm-user" href="settings.html#staff"><span class="adm-avatar">SK</span><span class="adm-user__text"><strong>Sam Keller</strong><small>Owner</small></span></a>
        <a class="icon-btn" href="login.html" aria-label="Sign out" data-tip="Sign out">${icon('logout')}</a>
      </div>`;

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-admin-menu]')) document.body.classList.toggle('adm-menu-open');
    else if (e.target.closest('.adm-scrim')) document.body.classList.remove('adm-menu-open');
    if (e.target.closest('[data-admin-notify]')) S.toast('3 new orders since you last looked · <a href="orders.html">View orders</a>');
    const t = e.target.closest('[data-admin-toast]');
    if (t) S.toast(t.dataset.adminToast);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('[data-admin-global]')) location.href = 'orders.html';
  });

  /* ---- Generic list table: filter tabs, search, select-all, bulk bar ------ */

  A.list = ({ rows, render, tabs = {}, searchText, onBulk, empty = 'Nothing matches those filters.' }) => {
    const body = $('[data-rows]');
    const state = { tab: 'all', q: '' };
    const pager = $('.adm-card__foot .pagination');
    if (pager && rows.length < 20) pager.hidden = true; // short lists fit on one page
    const selected = new Set();
    const draw = () => {
      const q = state.q.toLowerCase();
      const list = rows.filter((r) => (state.tab === 'all' || tabs[state.tab](r)) && (!q || searchText(r).toLowerCase().includes(q)));
      body.innerHTML = list.length ? list.map(render).join('') : `<tr><td colspan="20"><div class="empty"><span class="empty__icon">${icon('search')}</span><p>${empty}</p></div></td></tr>`;
      $$('[data-count]').forEach((el) => (el.textContent = el.dataset.count === 'shown' ? list.length : rows.filter(tabs[el.dataset.count] || (() => true)).length));
      selected.clear();
      bulk();
    };
    const bulk = () => {
      const bar = $('[data-bulk]');
      if (!bar) return;
      bar.hidden = !selected.size;
      $('[data-bulk-count]').textContent = selected.size;
      const all = $('[data-select-all]');
      const boxes = $$('[data-select]', body);
      if (all) {
        all.checked = boxes.length > 0 && selected.size === boxes.length;
        all.indeterminate = selected.size > 0 && selected.size < boxes.length;
      }
    };
    document.addEventListener('tab:change', (e) => {
      state.tab = e.detail;
      draw();
    });
    document.addEventListener('input', (e) => {
      if (e.target.matches('[data-list-search]')) {
        state.q = e.target.value;
        draw();
      }
    });
    document.addEventListener('change', (e) => {
      if (e.target.matches('[data-select-all]')) {
        $$('[data-select]', body).forEach((b) => {
          b.checked = e.target.checked;
          e.target.checked ? selected.add(b.value) : selected.delete(b.value);
        });
        bulk();
      } else if (e.target.matches('[data-select]')) {
        e.target.checked ? selected.add(e.target.value) : selected.delete(e.target.value);
        bulk();
      }
    });
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-bulk-action]');
      if (!b) return;
      S.toast(onBulk ? onBulk(b.dataset.bulkAction, [...selected]) : `${b.dataset.bulkAction} · ${selected.size} selected`);
      draw();
    });
    draw();
  };

  /* ---- Bar chart: one series, hover tooltip, table fallback --------------- */

  A.barChart = (el, data, { format = (v) => v, label = 'Value' } = {}) => {
    const W = 720, H = 240, pad = { t: 12, r: 8, b: 28, l: 44 };
    const max = Math.ceil(Math.max(...data.map((d) => d[1])) / 1000) * 1000;
    const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b, step = iw / data.length, bw = Math.min(28, step - 2);
    const y = (v) => pad.t + ih - (v / max) * ih;
    const ticks = [0, max / 2, max];
    el.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label} by day, bar chart">
        ${ticks.map((t) => `<line class="adm-chart__grid" x1="${pad.l}" x2="${W - pad.r}" y1="${y(t)}" y2="${y(t)}"/><text class="adm-chart__tick" x="${pad.l - 8}" y="${y(t) + 4}" text-anchor="end">${format(t)}</text>`).join('')}
        ${data.map(([name, v], i) => {
          const x = pad.l + i * step + (step - bw) / 2, top = y(v), h = pad.t + ih - top, r = Math.min(4, h);
          return `<g class="adm-chart__bar" data-i="${i}" tabindex="0" aria-label="${name}: ${format(v)}">
            <rect class="adm-chart__hit" x="${pad.l + i * step}" y="${pad.t}" width="${step}" height="${ih}"/>
            <path d="M${x} ${top + h}V${top + r}a${r} ${r} 0 0 1 ${r} ${-r}h${bw - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}V${top + h}z"/>
            ${i % 2 === 0 ? `<text class="adm-chart__tick" x="${x + bw / 2}" y="${H - 8}" text-anchor="middle">${name}</text>` : ''}
          </g>`;
        }).join('')}
      </svg>
      <div class="adm-chart__tip" hidden></div>
      <table class="visually-hidden"><caption>${label} by day</caption><tbody>${data.map(([n, v]) => `<tr><th scope="row">${n}</th><td>${format(v)}</td></tr>`).join('')}</tbody></table>`;
    const tip = $('.adm-chart__tip', el);
    const show = (g) => {
      const [name, v] = data[g.dataset.i];
      tip.innerHTML = `<small>${name}</small><strong class="num">${format(v)}</strong>`;
      tip.hidden = false;
      const r = g.getBoundingClientRect(), box = el.getBoundingClientRect();
      tip.style.left = `${Math.min(Math.max(r.left - box.left + r.width / 2, 60), box.width - 60)}px`;
    };
    el.addEventListener('pointerover', (e) => { const g = e.target.closest('.adm-chart__bar'); if (g) show(g); });
    el.addEventListener('focusin', (e) => { const g = e.target.closest('.adm-chart__bar'); if (g) show(g); });
    el.addEventListener('pointerleave', () => (tip.hidden = true));
    el.addEventListener('focusout', () => (tip.hidden = true));
  };

  /* ---- Pages --------------------------------------------------------------- */

  const thumb = (p) => `<img class="adm-thumb" src="${p.thumb}" alt="" loading="lazy" width="40" height="50">`;
  const orderRow = (o, { select = true } = {}) => `<tr>
      ${select ? `<td class="adm-table__check"><label class="check"><input type="checkbox" data-select value="${o.id}"><span class="visually-hidden">Select ${o.id}</span></label></td>` : ''}
      <td><a class="adm-link" href="order.html?id=${o.number}">#${o.number}</a></td>
      <td class="muted nowrap">${o.date}</td>
      <td><span class="adm-person">${A.avatar(o.customer, 'adm-avatar--sm')}${o.customer.name}</span></td>
      <td>${A.pill(o.payment)}</td>
      <td>${A.pill(o.fulfilment)}</td>
      <td class="muted">${o.count} ${o.count === 1 ? 'item' : 'items'}</td>
      <td class="num text-right">${money(o.total)}</td>
    </tr>`;

  if (page === 'dashboard') {
    const days = ['23 Nov', '24 Nov', '25 Nov', '26 Nov', '27 Nov', '28 Nov', '29 Nov', '30 Nov', '1 Dec', '2 Dec', '3 Dec', '4 Dec', '5 Dec', '6 Dec'];
    const sales = [1840, 2120, 1690, 2380, 2950, 4870, 4210, 3320, 2460, 2210, 2740, 2580, 3160, 1920];
    A.barChart($('[data-chart]'), days.map((d, i) => [d, sales[i]]), { format: (v) => '$' + v.toLocaleString('en-US'), label: 'Net sales' });
    $('[data-recent]').innerHTML = A.orders.slice(0, 6).map((o) => orderRow(o, { select: false })).join('');
    $('[data-low]').innerHTML = S.products.map((p) => [p, A.stock(p)]).filter(([, n]) => n <= 8).sort((a, b) => a[1] - b[1]).slice(0, 5)
      .map(([p, n]) => `<li>${thumb(p)}<span class="grow"><a class="adm-link" href="product.html?id=${p.id}">${p.name}</a><small class="muted">${p.category}</small></span>${n ? `<span class="status status--warning">${n} left</span>` : '<span class="status status--danger">Sold out</span>'}</li>`).join('');
    $('[data-top]').innerHTML = S.pick('best', 5).map((p, i) => `<li>${thumb(p)}<span class="grow"><a class="adm-link" href="product.html?id=${p.id}">${p.name}</a><small class="muted">${64 - i * 9} sold</small></span><span class="num">$${((64 - i * 9) * p.price).toLocaleString('en-US')}</span></li>`).join('');
  }

  if (page === 'orders')
    A.list({
      rows: A.orders,
      render: orderRow,
      searchText: (o) => `${o.number} ${o.customer.name} ${o.customer.email}`,
      tabs: {
        unfulfilled: (o) => o.fulfilment === 'unfulfilled' && o.payment === 'paid',
        unpaid: (o) => o.payment === 'pending' || o.payment === 'failed',
        shipped: (o) => o.fulfilment === 'shipped',
        completed: (o) => o.fulfilment === 'delivered',
        returns: (o) => o.fulfilment === 'returned' || o.payment === 'refunded',
      },
      empty: 'No orders match. Try another status or clear the search.',
      // Bulk "Mark as shipped" obeys the same rule as the single action: only paid, unfulfilled orders move
      onBulk: (action, ids) => {
        if (action !== 'Mark as shipped') return `${action} · ${ids.length} selected`;
        const picked = A.orders.filter((o) => ids.includes(o.id));
        const moved = picked.filter((o) => A.run(o, 'ship'));
        const skipped = picked.length - moved.length;
        return `${moved.length} marked as shipped${skipped ? ` · ${skipped} skipped (not paid, or already shipped)` : ''}`;
      },
    });

  if (page === 'products') {
    const status = (p) => (p.id === 'rib-tank-set' ? 'archived' : p.id === 'wrap-midi-skirt' ? 'draft' : 'active');
    A.list({
      rows: S.products,
      render: (p) => {
        const n = A.stock(p);
        return `<tr>
          <td class="adm-table__check"><label class="check"><input type="checkbox" data-select value="${p.id}"><span class="visually-hidden">Select ${p.name}</span></label></td>
          <td><span class="adm-product">${thumb(p)}<span><a class="adm-link" href="product.html?id=${p.id}">${p.name}</a><small class="muted">${p.colors.length * p.sizes.length} variants</small></span></span></td>
          <td>${A.pill(status(p))}</td>
          <td class="${n === 0 ? 'adm-neg' : n <= 8 ? 'adm-warn' : ''}"><span class="num">${n}</span> in stock</td>
          <td class="muted">${S.catLabel(p.category, p.gender)}</td>
          <td class="muted">${{ women: 'Women', men: 'Men', unisex: 'Unisex' }[p.gender]}</td>
          <td class="text-right">${S.tpl.price(p)}</td>
        </tr>`;
      },
      searchText: (p) => `${p.name} ${p.category} ${p.gender}`,
      tabs: { active: (p) => status(p) === 'active', draft: (p) => status(p) === 'draft', archived: (p) => status(p) === 'archived', low: (p) => A.stock(p) <= 8, sale: (p) => !!p.compareAt },
      empty: 'No products match. Try another tab or clear the search.',
    });
  }

  if (page === 'customers')
    A.list({
      rows: A.customers,
      render: (c) => `<tr>
          <td class="adm-table__check"><label class="check"><input type="checkbox" data-select value="${c.id}"><span class="visually-hidden">Select ${c.name}</span></label></td>
          <td><span class="adm-person">${A.avatar(c)}<span><strong>${c.name}</strong><small class="muted">${c.email}</small></span></span></td>
          <td class="muted">${c.city}</td>
          <td class="num">${c.orders}</td>
          <td class="num">$${c.spent.toLocaleString('en-US')}</td>
          <td class="muted">${c.since}</td>
          <td>${c.orders >= 5 ? '<span class="badge badge--pine">Loyal</span>' : c.orders === 1 ? '<span class="badge badge--outline">New</span>' : ''}</td>
        </tr>`,
      searchText: (c) => `${c.name} ${c.email} ${c.city}`,
      tabs: { returning: (c) => c.orders > 1, new: (c) => c.orders === 1, loyal: (c) => c.orders >= 5 },
    });

  if (page === 'discounts')
    A.list({
      rows: A.discounts,
      render: (d) => `<tr>
          <td class="adm-table__check"><label class="check"><input type="checkbox" data-select value="${d.code}"><span class="visually-hidden">Select ${d.code}</span></label></td>
          <td><strong class="adm-code">${d.code}</strong><small class="muted">${d.summary}</small></td>
          <td>${A.pill(d.status)}</td>
          <td class="muted">${d.type}</td>
          <td><span class="num">${d.used}</span><span class="muted"> / ${d.limit}</span></td>
          <td class="muted">${d.window}</td>
          <td class="text-right"><button class="icon-btn icon-btn--sm" data-admin-toast="Copied ${d.code}" aria-label="Copy ${d.code}">${icon('copy', 'icon--sm')}</button></td>
        </tr>`,
      searchText: (d) => `${d.code} ${d.summary}`,
      tabs: { active: (d) => d.status === 'active', scheduled: (d) => d.status === 'scheduled', expired: (d) => d.status === 'expired' },
    });

  if (page === 'order') {
    const o = A.orders.find((x) => String(x.number) === new URLSearchParams(location.search).get('id')) || A.orders[0];
    const set = (k, v) => $$(`[data-o="${k}"]`).forEach((el) => (el.innerHTML = v));
    document.title = `Order #${o.number} — Sorrel Admin`;
    set('number', '#' + o.number);
    set('date', o.date);
    set('payment', A.pill(o.payment));
    set('fulfilment', A.pill(o.fulfilment));
    set('items', o.items.map((l) => `<li><img class="adm-thumb adm-thumb--lg" src="${l.p.thumb}" alt=""><span class="grow"><a class="adm-link" href="product.html?id=${l.p.id}">${l.p.name}</a><small class="muted">${S.colors[l.p.colors[0]].name} · ${l.p.sizes[Math.min(2, l.p.sizes.length - 1)]} · SKU ${l.p.id.slice(0, 3).toUpperCase()}-${l.p.price}</small></span><span class="muted num">${money(l.p.price)} × ${l.qty}</span><strong class="num">${money(l.p.price * l.qty)}</strong></li>`).join(''));
    set('count', `${o.count} ${o.count === 1 ? 'item' : 'items'}`);
    set('subtotal', money(o.subtotal));
    set('shipping', o.shipping ? money(o.shipping) : 'Free');
    set('method', o.method);
    set('tax', money(o.tax));
    set('total', money(o.total));
    set('customer', `${A.avatar(o.customer)}<span><strong>${o.customer.name}</strong><small class="muted">${o.customer.orders} orders · $${o.customer.spent.toLocaleString('en-US')} spent</small></span>`);
    set('email', o.customer.email);
    set('city', o.customer.city);
    set('name', o.customer.name);
    const BASE = $('[data-timeline]').innerHTML;
    let pending = null; // action waiting on a confirm dialog
    const render = () => {
      set('payment', A.pill(o.payment));
      set('fulfilment', A.pill(o.fulfilment));
      const [stage, text] = A.stage(o);
      set('stage', stage);
      set('stage-text', text);
      const keys = A.allowed(o);
      $('[data-actions]').innerHTML = keys.length
        ? keys.map((k, i) => {
            const a = A.actions[k];
            return `<li><span class="grow"><strong>${a.label}</strong><small>${a.hint}</small></span><button class="btn btn--sm ${a.quiet ? 'btn--ghost adm-danger' : i === 0 ? '' : 'btn--secondary'}" data-action="${k}">${icon(a.icon, 'icon--sm')} ${a.label}</button></li>`;
          }).join('')
        : `<li><span class="grow muted">No actions are available for an order in this state.</span></li>`;
      $('[data-timeline]').innerHTML = o.events.map((e) => `<li><b>${e.title}</b><span>${e.detail}</span><time>${e.time}</time></li>`).join('') + BASE;
      $('[data-reset]').hidden = !o.events.length;
      // the two status tracks, with the current step marked
      const track = (el, steps, now, off) => {
        const at = steps.indexOf(now);
        el.innerHTML = (at < 0 ? [...steps.slice(0, 1), off] : steps).map((st, i, all) => {
          const cur = at < 0 ? i === all.length - 1 : i === at;
          const done = at >= 0 && i < at;
          return `<li class="${cur ? 'is-current' : done ? 'is-done' : ''}">${st[0].toUpperCase() + st.slice(1)}</li>`;
        }).join('');
      };
      track($('[data-track="payment"]'), ['pending', 'paid', 'refunded'], o.payment, o.payment);
      track($('[data-track="fulfilment"]'), ['unfulfilled', 'shipped', 'delivered', 'returned'], o.fulfilment, o.fulfilment);
    };
    const run = (key, details) => {
      if (A.run(o, key, details)) S.toast(A.actions[key].toast);
      render();
    };
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-action]');
      if (b) {
        const a = A.actions[b.dataset.action];
        if (a.confirm) { pending = b.dataset.action; S.open(a.confirm); }
        else run(b.dataset.action);
      }
      if (e.target.closest('[data-reset]')) {
        A.resetOrder(o);
        render();
        S.toast('Order put back to its sample state.');
      }
    });
    document.addEventListener('submit', (e) => {
      const f = e.target.closest('[data-confirm]');
      if (!f) return;
      e.preventDefault();
      const key = f.dataset.confirm;
      S.close();
      run(key, Object.fromEntries(new FormData(f)));
      pending = null;
    });
    render();
  }

  if (page === 'product') {
    const p = S.byId(new URLSearchParams(location.search).get('id')) || S.products[0];
    document.title = `${p.name} — Sorrel Admin`;
    $$('[data-p="name"]').forEach((el) => ('value' in el ? (el.value = p.name) : (el.textContent = p.name)));
    $('[data-p="price"]').value = p.price;
    $('[data-p="compare"]').value = p.compareAt || '';
    $('[data-p="category"]').innerHTML = S.categories.map((c) => `<option ${c === p.category ? 'selected' : ''}>${c}</option>`).join('');
    $('[data-p="gender"]').value = p.gender;
    $('[data-p="slug"]').value = p.id;
    $('[data-p="view"]').href = '../' + p.url;
    $('[data-p="media"]').innerHTML = p.gallery.map((src, i) => `<figure class="adm-media__item"><img src="${src.replace('w=1200&h=1500', 'w=300&h=375')}" alt="">${i === 0 ? '<figcaption class="badge badge--dark">Cover</figcaption>' : ''}</figure>`).join('') + `<button type="button" class="adm-media__add" data-admin-toast="The file picker would open here.">${icon('plus')}<span>Add image</span></button>`;
    $('[data-p="variants"]').innerHTML = p.colors.flatMap((c) => p.sizes.map((s) => {
      const out = p.soldOut.includes(s);
      const n = out ? 0 : ((c.length * 7 + s.length * 13 + p.price) % 14) + 1;
      return `<tr><td><span class="adm-person"><span class="swatch" style="--sw:${S.colors[c].hex}"></span>${S.colors[c].name}</span></td><td>${s}</td><td class="muted adm-code">${p.id.slice(0, 3).toUpperCase()}-${c.slice(0, 3).toUpperCase()}-${s.replace(' ', '')}</td><td><input class="input input--sm num" type="number" min="0" value="${p.price}" aria-label="Price for ${S.colors[c].name} ${s}"></td><td><input class="input input--sm num ${n === 0 ? 'adm-neg' : ''}" type="number" min="0" value="${n}" aria-label="Stock for ${S.colors[c].name} ${s}"></td></tr>`;
    })).join('');
    $('[data-p="variant-count"]').textContent = p.colors.length * p.sizes.length;
    const margin = () => {
      const price = Number($('[data-p="price"]').value), cost = Number($('[data-p="cost"]').value);
      $('[data-p="margin"]').textContent = price && cost ? `${Math.round(((price - cost) / price) * 100)}% margin · ${money(Math.round((price - cost) * 100) / 100)} profit` : '—';
    };
    $('[data-p="cost"]').value = Math.round(p.price * 0.38);
    document.addEventListener('input', (e) => { if (e.target.matches('[data-p="price"], [data-p="cost"]')) margin(); });
    margin();
  }

  if (page === 'content') {
    // Live preview: typing in a field updates the matching node in the preview card
    document.addEventListener('input', (e) => {
      const key = e.target.dataset.live;
      if (key) $$(`[data-live-out="${key}"]`).forEach((el) => (el.textContent = e.target.value));
    });
  }

  /* Any form marked data-admin-save shows a saved toast instead of submitting */
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('[data-admin-save]');
    if (!f) return;
    e.preventDefault();
    S.close && $('.modal.is-open, .drawer.is-open') && S.close();
    S.toast(f.dataset.adminSave || 'Changes saved.');
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-admin-save-btn]');
    if (b) {
      b.classList.add('is-loading');
      setTimeout(() => { b.classList.remove('is-loading'); S.toast(b.dataset.adminSaveBtn || 'Changes saved.'); }, 700);
    }
  });
})();
