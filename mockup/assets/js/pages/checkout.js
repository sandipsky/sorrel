/* SORREL — Checkout
   One page, three steps that open in sequence. Finished steps collapse to a
   one-line summary with an Edit link, so the shopper always sees what they
   entered without scrolling back through a form. */
(function () {
  const S = window.SORREL;
  const { $, $$ } = S;
  const form = $('[data-checkout]');
  const order = ['details', 'shipping', 'payment'];
  let current = Math.max(0, order.indexOf(location.hash.slice(1)));

  const val = (name) => (form.elements[name] ? form.elements[name].value.trim() : '');
  // The steps don't validate (so the flow can be clicked through empty), so
  // summaries fall back to sample details for anything left blank.
  const SAMPLE = { email: 'maya.lindqvist@example.com', fname: 'Maya', lname: 'Lindqvist', address: '2187 NW Thurman St', city: 'Portland', state: 'OR', zip: '97210' };
  const filled = (name) => val(name) || SAMPLE[name] || '';
  const method = () => val('ship') || 'standard';
  const payMethod = () => val('pay') || 'card';

  /* ---- Summary column ------------------------------------------------------ */
  const renderSummary = () => {
    const items = S.cart.items();
    if (!items.length) {
      location.replace('cart.html');
      return;
    }
    const t = S.cart.totals(method());
    if (payMethod() === 'cod') t.total = Math.round((t.total + 3) * 100) / 100;
    $('[data-co-items]').innerHTML = items.map((l) => S.tpl.lineItem(l, { mini: true })).join('');
    $('[data-promo]').innerHTML = S.tpl.promo();
    $('[data-totals]').innerHTML = S.tpl.totals(t, { method: method() });
    $$('[data-total-text]').forEach((el) => (el.textContent = S.money(t.total)));
    const std = S.cart.totals('standard').shipping;
    $('[data-ship-price="standard"]').textContent = std === 0 ? 'Free' : S.money(std);
  };

  /* ---- Steps --------------------------------------------------------------- */
  const doneText = {
    details: () => `<strong>${filled('email')}</strong><span>${filled('fname')} ${filled('lname')}, ${filled('address')}${val('apt') ? ', ' + val('apt') : ''}, ${filled('city')}, ${filled('state')} ${filled('zip')}</span>`,
    shipping: () => {
      const label = { standard: 'Standard · arrives Tue 9 – Thu 11 Dec', express: 'Express · arrives Mon 8 Dec', pickup: 'Pick up at Sorrel Tanner Row · ready in 2 hours' }[method()];
      const cost = S.cart.totals(method()).shipping;
      return `<strong>${label}</strong><span>${cost === 0 ? 'Free' : S.money(cost)}</span>`;
    },
  };

  const go = (i, { scroll = true } = {}) => {
    current = i;
    order.forEach((name, n) => {
      const el = $(`[data-step="${name}"]`);
      el.classList.toggle('is-current', n === i);
      el.classList.toggle('is-done', n < i);
      if (n < i && doneText[name]) $(`[data-done="${name}"]`).innerHTML = doneText[name]();
      const top = $(`[data-steps-item="${name}"]`);
      top.classList.toggle('is-current', n === i);
      top.classList.toggle('is-done', n < i);
      if (n === i) top.setAttribute('aria-current', 'step');
      else top.removeAttribute('aria-current');
    });
    history.replaceState(null, '', `#${order[i]}`);
    if (scroll) {
      const el = $(`[data-step="${order[i]}"]`);
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 16, behavior: 'smooth' });
      const first = $('input:not([type=checkbox]):not([type=radio]), select', $('.co-step__body', el));
      if (first && order[i] !== 'details') setTimeout(() => first.focus({ preventScroll: true }), 300);
    }
  };

  document.addEventListener('click', (e) => {
    const next = e.target.closest('[data-next]');
    if (next) {
      go(order.indexOf(next.dataset.next)); // no validation between steps in the mockup
      return;
    }
    const edit = e.target.closest('[data-edit]');
    if (edit) return go(order.indexOf(edit.dataset.edit));

    if (e.target.closest('[data-test-card]')) {
      form.elements.ccnumber.value = '4242 4242 4242 4242';
      form.elements.ccexp.value = '12 / 28';
      form.elements.cccsc.value = '123';
      $$('.field.is-invalid', $('[data-pay-panel="card"]')).forEach((f) => f.classList.remove('is-invalid'));
      return;
    }
    const ex = e.target.closest('[data-express]');
    if (ex) S.toast(`${ex.dataset.express} would open here — the wallet sheet replaces this form.`);

    const toggle = e.target.closest('[data-summary-toggle]');
    if (toggle) {
      const open = $('#co-summary').classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open);
      $('[data-summary-toggle-label]').textContent = open ? 'Hide order summary' : 'Show order summary';
    }
  });

  /* ---- Shipping + payment method changes ----------------------------------- */
  form.addEventListener('change', (e) => {
    if (e.target.name === 'ship') renderSummary();
    if (e.target.name === 'pay') {
      $$('[data-pay-panel]').forEach((p) => (p.hidden = p.dataset.payPanel !== payMethod()));
      $('[data-pay-label]').textContent = { card: 'Pay', paypal: 'Continue to PayPal ·', wallet: 'Continue to provider ·', cod: 'Place order ·' }[payMethod()];
      $('[data-pay-error]').hidden = true;
      renderSummary();
    }
    if (e.target.matches('[data-billing-same]')) $('[data-billing]').hidden = e.target.checked;
  });

  /* ---- Card field formatting ------------------------------------------------ */
  form.addEventListener('input', (e) => {
    const t = e.target;
    if (t.matches('[data-cc-number]')) t.value = t.value.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
    if (t.matches('[data-cc-exp]')) {
      const d = t.value.replace(/\D/g, '').slice(0, 4);
      t.value = d.length > 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d;
    }
    if (t.name === 'cccsc') t.value = t.value.replace(/\D/g, '').slice(0, 4);
  });

  /* ---- Place order ---------------------------------------------------------- */
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (current !== 2) return;
    // no validation in the mockup — Pay always proceeds (a card ending 0002 still shows the decline state)

    // Demo: card ending 0002 is always declined, so the error state can be reviewed.
    if (payMethod() === 'card' && val('ccnumber').replace(/\s/g, '').endsWith('0002')) {
      $('[data-pay-error]').hidden = false;
      $('[data-pay-error]').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const btn = $('[data-pay]');
    btn.classList.add('is-loading');
    const t = S.cart.totals(method());
    if (payMethod() === 'cod') t.total = Math.round((t.total + 3) * 100) / 100;
    S.storage.write(S.storage.KEY.order, {
      number: 'SR-' + (48000 + Math.floor(Math.random() * 900)),
      placed: new Date().toISOString(),
      items: S.cart.items(),
      totals: t,
      method: method(),
      pay: payMethod(),
      last4: val('ccnumber').replace(/\s/g, '').slice(-4) || '4242',
      customer: { email: filled('email'), first: filled('fname'), last: filled('lname'), address: filled('address'), apt: val('apt'), city: filled('city'), state: filled('state'), zip: filled('zip') },
    });
    setTimeout(() => {
      // Card → bank verification (3-D Secure). Redirect methods → provider hand-off. COD → straight to confirmation.
      location.href = payMethod() === 'card' ? 'payment.html' : payMethod() === 'cod' ? 'order-confirmation.html' : 'payment.html?state=redirect';
    }, 900);
  });

  document.addEventListener('cart:change', renderSummary);
  renderSummary();
  go(current, { scroll: false });
  if (new URLSearchParams(location.search).get('declined')) {
    go(2, { scroll: false });
    $('[data-pay-error]').hidden = false;
  }
})();
