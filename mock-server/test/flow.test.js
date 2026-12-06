// End-to-end checks of the mock server, run with `npm test`.
// They start the server in memory (nothing is written to data/) and talk to it over HTTP.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.MOCK_PERSIST = 'off';
process.env.MOCK_DELAY = '0';
process.env.MOCK_WEBHOOK_DELAY = '0';
const { build } = await import('../server.js');
const { db, reset, PASSWORDS } = await import('../src/db.js');

let server, base;
before(async () => { ({ server } = build()); await new Promise((r) => server.listen(0, r)); base = `http://localhost:${server.address().port}`; });
after(() => server.close());

/** A tiny browser: remembers cookies and sends the CSRF header on writes. */
function client() {
  const jar = {};
  const call = async (method, path, body, headers = {}) => {
    const res = await fetch(base + path, {
      method, redirect: 'manual',
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(method !== 'GET' && jar.csrftoken ? { 'X-CSRFToken': jar.csrftoken } : {}), Cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; '), ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });
    for (const sc of res.headers.getSetCookie()) { const [k, v] = sc.split(';')[0].split('='); if (v) jar[k] = v; else delete jar[k]; }
    const text = await res.text();
    return { status: res.status, body: text && res.headers.get('content-type')?.includes('json') ? JSON.parse(text) : text, headers: res.headers };
  };
  const api = (method) => (path, body, headers) => call(method, '/api/v1' + path, body, headers);
  return { jar, call, get: api('GET'), post: api('POST'), put: api('PUT'), patch: api('PATCH'), del: api('DELETE'), csrf: () => call('GET', '/api/v1/auth/csrf') };
}
const ADDRESS = { firstName: 'Ada', lastName: 'Lovelace', line1: '1 Analytical Way', city: 'Portland', region: 'OR', postalCode: '97210', country: 'US' };
const staffClient = async (email) => {
  const s = client();
  await s.csrf();
  assert.equal((await s.post('/admin/auth/login', { email, password: PASSWORDS.staff })).body.next, 'verify');
  assert.equal((await s.get('/admin/me')).body.code, 'two_step_required');
  assert.equal((await s.post('/admin/auth/verify', { code: PASSWORDS.code })).status, 200);
  return s;
};
/** Fills a bag and walks checkout up to the payment step. */
async function readyToPay(c, slug = 'everyday-organic-tee', quantity = 1) {
  await c.csrf();
  const p = (await c.get(`/products/${slug}`)).body;
  const variant = p.variants.find((v) => v.stock >= quantity);
  let r = await c.post('/cart/lines', { variantId: variant.id, quantity });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  await c.put('/checkout/contact', { email: 'ada@example.com' });
  await c.put('/checkout/address', { shipping: ADDRESS });
  r = await c.put('/checkout/shipping-method', { id: 'standard' });
  return { variant, cart: r.body };
}

test('catalogue: listing, filters, facets, paging, detail', async () => {
  const c = client();
  const all = (await c.get('/products?limit=10')).body;
  assert.equal(all.total, 25);
  assert.equal(all.results.length, 10);
  assert.ok(all.nextCursor);
  const next = (await c.get(`/products?limit=10&cursor=${all.nextCursor}`)).body;
  assert.notEqual(next.results[0].slug, all.results[0].slug);

  const sale = (await c.get('/products?sale=true&sort=price_asc')).body;
  assert.equal(sale.total, db.products.filter((p) => db.variants.some((v) => v.productId === p.id && v.compareAt)).length);
  assert.ok(sale.total >= 8);
  assert.ok(sale.results.every((p) => p.compareAtPrice));
  assert.ok(sale.results[0].price.amount <= sale.results[1].price.amount);

  const men = (await c.get('/products?department=men')).body;
  assert.ok(men.results.every((p) => ['men', 'unisex'].includes(p.department)));
  assert.ok(men.facets.find((f) => f.key === 'category').options.every((o) => !['dresses', 'skirts-and-shorts'].includes(o.value)));

  assert.equal((await c.get('/products?q=wool')).body.results.some((p) => p.slug === 'belted-wool-trench'), true);
  assert.equal((await c.get('/products?sort=nope')).status, 400);

  const p = (await c.get('/products/waxed-field-jacket')).body;
  assert.equal(p.variants.length, 15);
  assert.equal(p.variants.find((v) => v.size === 'XS').stock, 0);
  assert.equal(p.price.currency, 'USD');
  assert.equal((await c.get('/products/rib-tank-set')).body.badge, 'sold_out');
  assert.equal((await c.get('/products/nope')).body.code, 'not_found');
  assert.equal((await c.get('/products/waxed-field-jacket/reviews')).body.breakdown.length, 5);
  assert.equal((await c.get('/products/waxed-field-jacket/related')).body.results.length, 4);
  assert.equal((await c.get('/search/suggest?q=jack')).body.products.length > 0, true);
  assert.equal((await c.get('/content/home')).body.sections.some((s) => s.type === 'journal'), false);
});

test('writes need the CSRF header', async () => {
  const c = client();
  const r = await c.post('/cart/lines', { variantId: 'x' });
  assert.equal(r.status, 403);
  assert.equal(r.body.code, 'csrf_failed');
});

test('bag: add, totals, promo codes, stock limits', async () => {
  reset();
  const c = client();
  await c.csrf();
  assert.deepEqual((await c.get('/cart')).body.lines, []);
  const tee = (await c.get('/products/everyday-organic-tee')).body;
  const v = tee.variants.find((x) => x.stock > 3);
  let cart = (await c.post('/cart/lines', { variantId: v.id, quantity: 2 })).body;
  assert.equal(cart.totals.subtotal.amount, 7600);
  assert.equal(cart.totals.shipping, null);
  assert.equal(cart.totals.freeShippingRemaining.amount, 7400);
  assert.equal(cart.totals.tax.amount, 608);

  cart = (await c.post('/cart/promo', { code: 'welcome10' })).body;
  assert.equal(cart.promoCode, 'WELCOME10');
  assert.equal(cart.totals.discount.amount, 760);
  assert.equal((await c.post('/cart/promo', { code: 'NOPE' })).body.code, 'promo_invalid');
  assert.equal((await c.post('/cart/promo', { code: 'AUTUMN15' })).body.code, 'promo_expired');
  assert.equal((await c.post('/cart/promo', { code: 'KNIT20' })).body.code, 'promo_not_started');
  assert.equal((await c.post('/cart/promo', { code: 'VIP25' })).body.code, 'promo_minimum');

  const line = cart.lines[0];
  assert.equal((await c.patch(`/cart/lines/${line.id}`, { quantity: 99 })).body.code, 'out_of_stock');
  cart = (await c.patch(`/cart/lines/${line.id}`, { quantity: 1 })).body;
  assert.equal(cart.totals.itemCount, 1);
  const soldOut = (await c.get('/products/waxed-field-jacket')).body.variants.find((x) => x.stock === 0);
  assert.equal((await c.post('/cart/lines', { variantId: soldOut.id })).status, 409);
  cart = (await c.del(`/cart/lines/${line.id}`)).body;
  assert.equal(cart.lines.length, 0);
});

test('guest checkout with a card: pending, then paid by webhook; idempotent', async () => {
  reset();
  const c = client();
  const { variant } = await readyToPay(c, 'everyday-organic-tee', 2);
  assert.equal((await c.get('/checkout/shipping-methods')).body.results.length, 3);
  assert.equal((await c.post('/checkout/complete', { paymentMethod: 'card' })).status, 400); // no Idempotency-Key

  const key = { 'Idempotency-Key': 'key-1' };
  const first = await c.post('/checkout/complete', { paymentMethod: 'card' }, key);
  assert.equal(first.status, 201, JSON.stringify(first.body));
  assert.equal(first.body.order.status, 'pending_payment');
  assert.equal(first.body.next.type, 'client_secret');
  const again = await c.post('/checkout/complete', { paymentMethod: 'card' }, key);
  assert.equal(again.body.order.number, first.body.order.number);
  assert.equal(db.orders.filter((o) => o.number === first.body.order.number).length, 1);
  assert.equal(db.variants.find((v) => v.id === variant.id).stock, variant.stock - 2);
  assert.deepEqual((await c.get('/cart')).body.lines, []);

  const { number, guestToken } = first.body.order;
  assert.equal((await c.get(`/orders/${number}/status`)).status, 404); // no token
  await c.call('POST', '/mock-gateway/confirm', { clientSecret: first.body.next.clientSecret, cardNumber: '4242 4242 4242 4242' });
  const status = (await c.get(`/orders/${number}/status?token=${guestToken}`)).body;
  assert.equal(status.status, 'confirmed');
  assert.equal(status.payment.last4, '4242');
});

test('a declined card cancels the order and puts the stock back; retry works', async () => {
  reset();
  const c = client();
  const { variant } = await readyToPay(c);
  const r = (await c.post('/checkout/complete', { paymentMethod: 'card' }, { 'Idempotency-Key': 'key-2' })).body;
  await c.call('POST', '/mock-gateway/confirm', { clientSecret: r.next.clientSecret, cardNumber: '4000 0000 0000 0002' });
  const path = `/orders/${r.order.number}`;
  const s = (await c.get(`${path}/status?token=${r.order.guestToken}`)).body;
  assert.equal(s.status, 'cancelled');
  assert.equal(s.payment.status, 'failed');
  assert.equal(db.variants.find((v) => v.id === variant.id).stock, variant.stock);

  const retry = (await c.post(`${path}/retry-payment?token=${r.order.guestToken}`, { paymentMethod: 'paypal', returnUrl: 'http://localhost:5173/checkout/return' })).body;
  assert.equal(retry.next.type, 'redirect');
  const secret = new URL(retry.next.url).searchParams.get('secret');
  const page = await c.call('GET', `/mock-gateway/pay?secret=${secret}`);
  assert.match(page.body, /Approve payment/);
  const res = await fetch(`${base}/mock-gateway/pay`, { method: 'POST', redirect: 'manual', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ secret, outcome: 'success', returnUrl: 'http://localhost:5173/checkout/return' }) });
  assert.equal(res.status, 303);
  assert.match(res.headers.get('location'), /order=SR-\d+&token=/);
  assert.equal((await c.get(`${path}/status?token=${r.order.guestToken}`)).body.status, 'confirmed');
});

test('the last unit can only be sold once', async () => {
  reset();
  const v = db.variants.find((x) => x.stock > 0);
  v.stock = 1;
  const slug = db.products.find((p) => p.id === v.productId).slug;
  const a = client(), b = client();
  for (const c of [a, b]) {
    await c.csrf();
    assert.equal((await c.post('/cart/lines', { variantId: v.id })).status, 200);
    await c.put('/checkout/contact', { email: 'x@example.com' });
    await c.put('/checkout/address', { shipping: ADDRESS });
    await c.put('/checkout/shipping-method', { id: 'express' });
  }
  assert.equal((await a.post('/checkout/complete', { paymentMethod: 'cod' }, { 'Idempotency-Key': 'a' })).status, 201);
  const second = await b.post('/checkout/complete', { paymentMethod: 'cod' }, { 'Idempotency-Key': 'b' });
  assert.equal(second.body.code, 'out_of_stock');
  assert.ok(slug);
});

test('accounts: register, sign in, bag merge, addresses, wishlist, password reset', async () => {
  reset();
  const c = client();
  await c.csrf();
  assert.equal((await c.get('/me')).body.customer, null);
  assert.equal((await c.get('/me/orders')).status, 401);
  const tee = (await c.get('/products/everyday-organic-tee')).body;
  await c.post('/cart/lines', { variantId: tee.variants.find((v) => v.stock > 0).id });

  assert.equal((await c.post('/auth/register', { email: 'maya.lindqvist@example.com', password: 'longenough', firstName: 'M', lastName: 'L' })).body.code, 'email_taken');
  assert.equal((await c.post('/auth/register', { email: 'new@example.com', password: 'short', firstName: 'N', lastName: 'P' })).status, 400);
  assert.equal((await c.post('/auth/register', { email: 'new@example.com', password: 'longenough', firstName: 'Nia', lastName: 'Park' })).status, 201);
  assert.equal((await c.get('/me')).body.customer.email, 'new@example.com');
  assert.equal((await c.get('/cart')).body.lines.length, 1); // the guest bag came along

  const addr = (await c.post('/me/addresses', ADDRESS)).body;
  assert.equal(addr.isDefault, true);
  assert.equal((await c.post('/me/addresses', { ...ADDRESS, postalCode: 'bad' })).body.fields.postalCode.length, 1);
  await c.put('/me/wishlist/waxed-field-jacket');
  assert.equal((await c.get('/me/wishlist')).body.results[0].slug, 'waxed-field-jacket');
  await c.post('/auth/logout');
  assert.equal((await c.get('/me')).body.customer, null);

  await c.post('/auth/forgot-password', { email: 'new@example.com' });
  assert.equal((await c.post('/auth/forgot-password', { email: 'nobody@example.com' })).status, 204);
  const token = (await c.call('GET', '/__mock/outbox')).body.results.find((m) => m.subject === 'Reset your password').token;
  assert.equal((await c.post('/auth/reset-password', { token, password: 'brandnewpass' })).status, 200);
  await c.post('/auth/logout');
  assert.equal((await c.post('/auth/login', { email: 'new@example.com', password: 'longenough' })).body.code, 'invalid_credentials');
  assert.equal((await c.post('/auth/login', { email: 'new@example.com', password: 'brandnewpass' })).status, 200);

  const maya = client();
  await maya.csrf();
  await maya.post('/auth/login', { email: 'maya.lindqvist@example.com', password: PASSWORDS.customer });
  const orders = (await maya.get('/me/orders')).body;
  assert.equal(orders.total, 2);
  assert.equal((await maya.get(`/me/orders/${orders.results[0].number}`)).body.lines.length > 0, true);
  assert.equal((await c.get(`/me/orders/${orders.results[0].number}`)).status, 404); // someone else's order
});

test('staff: two-step sign-in, order actions follow the state machine', async () => {
  reset();
  const s = await staffClient('sam.keller@sorrel.example');
  const me = (await s.get('/admin/me')).body;
  assert.equal(me.role, 'owner');

  const list = (await s.get('/admin/orders?tab=unfulfilled')).body;
  assert.equal(list.counts.all, 14);
  assert.equal(list.counts.unfulfilled, 3);
  assert.equal(list.results.length, 3);

  let o = (await s.get('/admin/orders/SR-48231')).body;
  assert.deepEqual(o.allowedActions, ['ship', 'refund', 'cancel']);
  assert.equal(o.stage.label, 'Ready to fulfil');
  assert.equal((await s.post('/admin/orders/SR-48231/actions/deliver')).body.code, 'not_allowed');
  o = (await s.post('/admin/orders/48231/actions/ship', { carrier: 'UPS', trackingNumber: '1ZTEST' })).body;
  assert.equal(o.fulfilmentStatus, 'shipped');
  assert.deepEqual(o.allowedActions, ['deliver']);
  assert.equal(o.timeline[0].kind, 'ship');
  o = (await s.post('/admin/orders/SR-48231/actions/deliver')).body;
  o = (await s.post('/admin/orders/SR-48231/actions/receive_return')).body;
  assert.equal(o.stage.label, 'Refund due');
  o = (await s.post('/admin/orders/SR-48231/actions/refund', { reason: 'Changed mind' })).body;
  assert.deepEqual([o.paymentStatus, o.fulfilmentStatus, o.allowedActions.length], ['refunded', 'returned', 0]);

  const bulk = (await s.post('/admin/orders/bulk-action', { action: 'ship', numbers: ['SR-48230', 'SR-48229', 'SR-48228', 'SR-48227'] })).body;
  assert.deepEqual(bulk.done, ['SR-48230', 'SR-48229']);
  assert.equal(bulk.skipped.length, 2);
  assert.equal((await s.get('/admin/audit-log')).body.count >= 6, true);
  assert.equal((await s.get('/admin/dashboard?days=7')).body.series.length, 7);
});

test('staff roles: each sees only what its permissions allow', async () => {
  reset();
  const f = await staffClient('farah.aziz@sorrel.example'); // fulfilment
  assert.equal((await f.get('/admin/orders')).status, 200);
  assert.equal((await f.get('/admin/orders/SR-48231')).body.customer.email, null); // no customers permission
  assert.deepEqual((await f.get('/admin/orders/SR-48231')).body.allowedActions, ['ship']);
  assert.equal((await f.post('/admin/orders/SR-48231/actions/refund')).body.code, 'permission_denied');
  assert.equal((await f.get('/admin/customers')).status, 403);
  assert.equal((await f.get('/admin/settings/general')).status, 403);
  const guest = client();
  assert.equal((await guest.get('/admin/orders')).status, 401);
});

test('staff: products, stock, discounts, content publish', async () => {
  reset();
  const s = await staffClient('sam.keller@sorrel.example');
  const list = (await s.get('/admin/products?tab=out')).body;
  assert.equal(list.counts.all, 25);
  assert.ok(list.results.some((p) => p.slug === 'rib-tank-set'));

  let p = (await s.post('/admin/products', { name: 'Test Scarf' })).body;
  assert.equal(p.status, 'draft');
  assert.equal((await client().get('/products/test-scarf')).status, 404); // drafts are hidden from the shop
  const colours = (await s.get('/admin/colours')).body.results;
  p = (await s.put(`/admin/products/${p.id}/options`, { colorIds: [colours[0].id], sizes: ['One size'] })).body;
  assert.equal(p.variants.length, 1);
  p = (await s.patch(`/admin/variants/${p.variants[0].id}`, { price: 4500 })).body;
  p = (await s.post(`/admin/variants/${p.variants[0].id}/stock`, { setTo: 12, reason: 'restock' })).body;
  assert.equal(p.stock, 12);
  const stale = await s.patch(`/admin/products/${p.id}`, { status: 'active', updatedAt: '2020-01-01T00:00:00Z' });
  assert.equal(stale.body.code, 'conflict');
  p = (await s.patch(`/admin/products/${p.id}`, { status: 'active', updatedAt: p.updatedAt })).body;
  assert.equal((await client().get('/products/test-scarf')).body.price.amount, 4500);

  const up = (await s.post(`/admin/products/${p.id}/media`, { filename: 'a.jpg', contentType: 'image/jpeg', size: 1000 })).body;
  assert.equal((await fetch(up.uploadUrl, { method: 'PUT', body: 'x' })).status, 200);
  p = (await s.post(`/admin/products/${p.id}/media/${up.mediaId}/confirm`, { alt: 'Scarf' })).body;
  assert.equal(p.images.length, 1);

  const d = (await s.post('/admin/discounts', { code: 'spring5', kind: 'percentage', value: 5 })).body;
  assert.equal(d.status, 'active');
  assert.equal((await s.post('/admin/discounts', { code: 'spring5', kind: 'percentage', value: 5 })).status, 400);
  const used = (await s.get('/admin/discounts')).body.results.find((x) => x.code === 'WELCOME10');
  assert.equal((await s.patch(`/admin/discounts/${used.id}`, { value: 50 })).body.code, 'not_allowed');

  const home = (await s.get('/admin/content/announcement')).body;
  await s.put('/admin/content/announcement', { draft: { enabled: true, messages: ['Hello'] } });
  assert.notEqual((await client().get('/content/announcement')).body.messages[0], 'Hello'); // not live yet
  const link = (await s.post('/admin/content/announcement/preview-link')).body;
  assert.equal((await client().get(`/content/announcement?preview=${link.token}`)).body.messages[0], 'Hello');
  await s.post('/admin/content/announcement/publish');
  assert.equal((await client().get('/content/announcement')).body.messages[0], 'Hello');
  assert.ok(home.published);

  assert.equal((await s.get('/admin/customers?segment=vip')).body.results.every((u) => u.totalSpent.amount >= 90000), true);
  assert.equal((await s.get('/admin/staff')).body.results.length, 5);
  const owner = (await s.get('/admin/me')).body;
  assert.equal((await s.patch(`/admin/staff/${owner.id}`, { role: 'manager' })).body.code, 'not_allowed'); // the last owner stays
});

test('developer switches: forced status and unknown routes', async () => {
  const c = client();
  assert.equal((await c.get('/products?__status=500')).status, 500);
  assert.equal((await c.get('/nope')).body.code, 'not_found');
  assert.equal((await c.call('GET', '/healthz')).body.status, 'ok');
});
