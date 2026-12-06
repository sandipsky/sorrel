/* SORREL — Order confirmation
   Reads the order snapshot written by checkout.js. Falls back to a demo order
   so this page can be opened directly while reviewing the mockup. */
(function () {
  const S = window.SORREL;
  const { $, $$ } = S;

  const demoItems = [
    { id: 'everyday-organic-tee', color: 'white', size: 'M', qty: 1 },
    { id: 'tapered-utility-trouser', color: 'khaki', size: '32', qty: 1 },
  ];
  const o = S.storage.read(S.storage.KEY.order, null) || {
    number: 'SR-48213',
    placed: new Date().toISOString(),
    items: demoItems,
    totals: { subtotal: 134, discount: 0, code: null, shipping: 6, tax: 10.72, total: 150.72, count: 2 },
    method: 'standard',
    pay: 'card',
    last4: '4242',
    customer: { email: 'maya.lindqvist@example.com', first: 'Maya', last: 'Lindqvist', address: '2218 NW Kearney Street', apt: 'Apt 4B', city: 'Portland', state: 'Oregon', zip: '97210' },
  };

  const set = (key, html) => $$(`[data-o="${key}"]`).forEach((el) => (el.innerHTML = html));
  const placed = new Date(o.placed);
  const c = o.customer;

  set('number', o.number);
  set('date', placed.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }));
  set('time', placed.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase());
  set('first', c.first);
  set('email', c.email);
  set('count', o.totals.count);
  set('address', `${c.first} ${c.last}<br>${c.address}${c.apt ? ', ' + c.apt : ''}<br>${c.city}, ${c.state} ${c.zip}`);
  set('method', { standard: 'Standard · Tracked<br>3–5 business days', express: 'Express · Tracked<br>1–2 business days', pickup: 'Store pickup<br>Sorrel Tanner Row, Portland' }[o.method]);
  set('eta', { standard: 'Tue 9 – Thu 11 Dec', express: 'Mon 8 Dec', pickup: 'Ready today, 2 hours' }[o.method]);
  set('eta-short', { standard: 'By Thu 11 Dec', express: 'Mon 8 Dec', pickup: 'Collect in store' }[o.method]);
  set('pay', { card: `Visa ending ${o.last4}<br>Billing same as delivery`, paypal: 'PayPal<br>' + c.email, wallet: 'Digital wallet<br>Approved in provider app', cod: 'Cash on delivery<br>Pay the courier on arrival' }[o.pay]);

  $('[data-o-items]').innerHTML = o.items.map((l) => S.tpl.lineItem(l, { mini: true }).replace('</p>\n        </div>', `</p><p class="line-item__meta">Qty ${l.qty}</p></div>`)).join('');
  $('[data-o-totals]').innerHTML = S.tpl.totals(o.totals, { method: o.method, final: true });
  document.title = `Order ${o.number} confirmed — Sorrel`;
})();
