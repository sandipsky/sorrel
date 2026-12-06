// Storefront API — /api/v1/…   (docs/API_ENDPOINTS.md, section 2)
import { db, email, money, now, CURRENCY } from './db.js';
import { fail, invalid, need, newId } from './http.js';
import { attachSession, checkPassword, customer, customerOut, endSession, findUserByEmail, issueCsrf, makeToken, startSession, useToken } from './auth.js';
import { card, category, detail, findProduct, listing, page, reviewsFor } from './catalog.js';
import { cartOut, getCart, mergeGuestCart, methodOut, ops, totals } from './cart.js';
import { findOrder, orderOut, paymentMethods, placeOrder, retryPayment } from './orders.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const checkEmail = (v, field = 'email') => { if (!EMAIL.test(String(v || ''))) invalid({ [field]: ['Enter a valid email address.'] }); return String(v).trim().toLowerCase(); };
const ADDRESS = ['firstName', 'lastName', 'line1', 'city', 'region', 'postalCode', 'country'];
function cleanAddress(a, prefix = '') {
  const fields = {};
  for (const k of ADDRESS) if (!a?.[k]) fields[prefix + k] = ['This field is required.'];
  if (a?.country && !db.settings.countries.includes(a.country)) fields[prefix + 'country'] = ['We don’t deliver there yet.'];
  if (a?.postalCode && a.country === 'US' && !/^\d{5}(-\d{4})?$/.test(a.postalCode)) fields[prefix + 'postalCode'] = ['Enter a valid ZIP code.'];
  if (Object.keys(fields).length) invalid(fields);
  return { firstName: a.firstName, lastName: a.lastName, line1: a.line1, line2: a.line2 || '', city: a.city, region: a.region, postalCode: a.postalCode, country: a.country, phone: a.phone || '' };
}
/** A guest may read an order only with its token; a customer may read their own. */
const orderFor = (c) => {
  const o = findOrder(c.params.number);
  if (!(c.user && o.userId === c.user.id) && c.q('token') !== o.guestToken) fail(404, 'not_found', 'No such order.');
  return o;
};
const wishlistOut = (u) => ({ results: u.wishlist.map((id) => db.products.find((p) => p.id === id)).filter((p) => p && p.status === 'active').map(card) });

export function storefront(app) {
  const api = app.group('/api/v1');

  /* ---- Session and sign-in ------------------------------------------------ */

  api.get('/auth/csrf', (c) => { issueCsrf(c); });

  api.post('/auth/register', (c) => {
    const b = need(c.body, 'email', 'password', 'firstName', 'lastName');
    const address = checkEmail(b.email);
    checkPassword(b.password);
    if (findUserByEmail(address)) fail(422, 'email_taken', 'An account with that email already exists. Sign in instead.', { fields: { email: ['Already registered.'] } });
    const u = { id: newId(), email: address, password: b.password, emailVerified: false, firstName: b.firstName, lastName: b.lastName, isStaff: false, role: null, isActive: true, addresses: [], sizes: {}, preferences: { newCollections: !!b.marketing, restockAlerts: false }, wishlist: [], note: '', tags: [], createdAt: now() };
    db.users.push(u);
    // Orders placed as a guest with this email now belong to the account
    db.orders.filter((o) => o.email === address && !o.userId).forEach((o) => (o.userId = u.id));
    email(address, 'Confirm your email address', { token: makeToken('verify', u.id) });
    mergeGuestCart(c, u);
    startSession(c, u);
    c.status = 201;
    return customerOut(u);
  });

  api.post('/auth/login', (c) => {
    const b = need(c.body, 'email', 'password');
    const u = findUserByEmail(b.email);
    if (!u || u.isStaff || !u.isActive || u.password !== b.password) fail(401, 'invalid_credentials', 'That email and password don’t match.');
    mergeGuestCart(c, u);
    startSession(c, u);
    return customerOut(u);
  });

  api.post('/auth/logout', (c) => { endSession(c); });

  api.post('/auth/forgot-password', (c) => {
    const u = findUserByEmail(need(c.body, 'email').email);
    if (u && !u.isStaff) email(u.email, 'Reset your password', { token: makeToken('reset', u.id) });
    // Always 204, so nobody can find out which addresses have accounts
  });

  api.post('/auth/reset-password', (c) => {
    const b = need(c.body, 'token', 'password');
    checkPassword(b.password);
    const t = useToken(b.token, 'reset');
    const u = db.users.find((x) => x.id === t.userId);
    u.password = b.password;
    startSession(c, u);
    return customerOut(u);
  });

  api.post('/auth/verify-email', (c) => {
    const t = useToken(need(c.body, 'token').token, 'verify');
    const u = db.users.find((x) => x.id === t.userId);
    if (t.newEmail) u.email = t.newEmail;
    u.emailVerified = true;
    return customerOut(u);
  });

  api.post('/auth/resend-verification', (c) => { const u = customer(c); email(u.email, 'Confirm your email address', { token: makeToken('verify', u.id) }); });

  /* ---- Catalogue ---------------------------------------------------------- */

  api.get('/products', (c) => listing(c));
  api.get('/products/:slug', (c) => detail(findProduct(c.params.slug)));
  api.get('/products/:slug/related', (c) => ({ results: findProduct(c.params.slug).relatedIds.map((id) => db.products.find((p) => p.id === id)).filter((p) => p?.status === 'active').slice(0, 4).map(card) }));
  api.get('/products/:slug/reviews', (c) => reviewsFor(findProduct(c.params.slug), c));

  api.post('/products/:slug/reviews', (c) => {
    const u = customer(c);
    const p = findProduct(c.params.slug);
    const b = need(c.body, 'rating', 'title', 'body');
    if (![1, 2, 3, 4, 5].includes(b.rating)) invalid({ rating: ['Choose 1 to 5 stars.'] });
    const bought = db.orders.find((o) => o.userId === u.id && o.paymentStatus === 'paid' && o.lines.some((l) => l.productId === p.id));
    if (!bought) fail(403, 'permission_denied', 'Only customers who bought this product can review it.');
    const r = { id: newId(), productId: p.id, rating: b.rating, title: b.title, body: b.body, author: `${u.firstName} ${u.lastName[0]}.`, verifiedBuyer: true, sizeBought: bought.lines.find((l) => l.productId === p.id).size, fit: b.fit || 'true', helpfulCount: 0, status: 'pending', createdAt: now() };
    db.reviews.push(r);
    c.status = 201;
    return { id: r.id, status: 'pending', message: 'Thanks. Your review will appear once it has been checked.' };
  });

  api.post('/reviews/:id/helpful', (c) => {
    const r = db.reviews.find((x) => x.id === c.params.id) || fail(404, 'not_found', 'No such review.');
    const voter = c.cookies.sessionid || c.cookies.csrftoken || 'anon';
    const key = `${r.id}:${voter}`;
    if (!db.helpful[key]) { db.helpful[key] = 1; r.helpfulCount += 1; }
    return { helpfulCount: r.helpfulCount };
  });

  api.post('/products/:slug/notify', (c) => {
    const b = need(c.body, 'variantId', 'email');
    findProduct(c.params.slug);
    db.restock.push({ variantId: b.variantId, email: checkEmail(b.email), at: now() });
  });

  api.get('/categories', () => ({ results: db.categories.map((x) => ({ id: x.id, slug: x.slug, name: x.name, labelMen: x.labelMen, departments: ['dresses', 'skirts-and-shorts'].includes(x.slug) ? ['women'] : ['women', 'men'] })) }));

  api.get('/search/suggest', (c) => {
    const q = (c.q('q') || '').trim().toLowerCase();
    if (q.length < 2) return { products: [], categories: [] };
    const products = db.products.filter((p) => p.status === 'active' && `${p.name} ${category(p.categoryId).name}`.toLowerCase().includes(q)).slice(0, 4).map(card);
    return { products, categories: db.categories.filter((x) => x.name.toLowerCase().includes(q)).map((x) => ({ slug: x.slug, name: x.name })) };
  });

  api.get('/size-guides/:id', (c) => db.sizeGuides[c.params.id] || fail(404, 'not_found', 'No such size guide.'));

  /* ---- Content ------------------------------------------------------------ */

  const content = (c, key) => {
    const block = db.content[key] || fail(404, 'not_found', 'No such content.');
    const preview = c.q('preview') && db.previews[c.q('preview')]?.key === key && db.previews[c.q('preview')].expiresAt > Date.now();
    if (c.q('preview') && !preview) fail(422, 'token_invalid', 'That preview link is wrong or has expired.');
    return preview ? block.draft : block.published;
  };
  api.get('/navigation', (c) => content(c, 'navigation'));
  api.get('/content/home', (c) => { const v = content(c, 'home'); return { sections: v.sections.filter((s) => s.enabled) }; });
  api.get('/content/announcement', (c) => { const v = content(c, 'announcement'); return { messages: v.enabled ? v.messages : [] }; });
  api.get('/pages/:slug', (c) => { const p = db.pages.find((x) => x.slug === c.params.slug) || fail(404, 'not_found', 'No such page.'); return { slug: p.slug, title: p.title, body: p.body, seo: p.seo }; });

  /* ---- Bag ---------------------------------------------------------------- */

  api.get('/cart', (c) => cartOut(getCart(c)));
  api.post('/cart/lines', (c) => { const b = need(c.body, 'variantId'); return ops.add(getCart(c, { create: true }), b.variantId, b.quantity ?? 1); });
  api.patch('/cart/lines/:lineId', (c) => ops.update(getCart(c), c.params.lineId, c.body));
  api.delete('/cart/lines/:lineId', (c) => ops.remove(getCart(c), c.params.lineId));
  api.post('/cart/promo', (c) => ops.promo(getCart(c, { create: true }), need(c.body, 'code').code));
  api.delete('/cart/promo', (c) => ops.promo(getCart(c), null));
  api.patch('/cart', (c) => {
    const cart = getCart(c, { create: true });
    for (const k of ['giftNote', 'orderNote']) if (typeof c.body[k] === 'string') cart[k] = c.body[k].slice(0, 500);
    return ops.touch(cart);
  });

  /* ---- Checkout ----------------------------------------------------------- */

  api.put('/checkout/contact', (c) => {
    const cart = getCart(c, { create: true });
    cart.email = checkEmail(need(c.body, 'email').email);
    cart.marketing = !!c.body.marketing;
    return ops.touch(cart);
  });
  api.put('/checkout/address', (c) => {
    const cart = getCart(c, { create: true });
    cart.shippingAddress = cleanAddress(need(c.body, 'shipping').shipping, 'shipping.');
    cart.billingAddress = c.body.billing ? cleanAddress(c.body.billing, 'billing.') : null;
    return ops.touch(cart);
  });
  api.get('/checkout/shipping-methods', (c) => { const cart = getCart(c); const sub = totals(cart).subtotal; return { results: db.shippingMethods.filter((m) => m.active).map((m) => methodOut(m, sub, cart)) }; });
  api.put('/checkout/shipping-method', (c) => {
    const cart = getCart(c, { create: true });
    const m = db.shippingMethods.find((x) => x.id === need(c.body, 'id').id && x.active) || invalid({ id: ['Choose one of the listed methods.'] });
    cart.shippingMethodId = m.id;
    return ops.touch(cart);
  });
  api.get('/checkout/payment-methods', () => ({ results: paymentMethods() }));
  api.post('/checkout/complete', (c) => { c.status = 201; return placeOrder(c, getCart(c), need(c.body, 'paymentMethod'), c.header('idempotency-key')); });

  /* ---- Orders ------------------------------------------------------------- */

  api.get('/orders/lookup', (c) => {
    const o = db.orders.find((x) => x.number === String(c.q('number', '')).toUpperCase() && x.email === String(c.q('email', '')).toLowerCase());
    if (o) email(o.email, `Your order ${o.number}`, { orderNumber: o.number, guestToken: o.guestToken });
  });
  api.get('/orders/:number/status', (c) => orderOut(orderFor(c)));
  api.post('/orders/:number/retry-payment', (c) => retryPayment(c, orderFor(c), need(c.body, 'paymentMethod')));

  /* ---- Account ------------------------------------------------------------ */

  api.get('/me', (c) => ({ customer: c.user ? customerOut(c.user) : null }));
  api.patch('/me', (c) => {
    const u = customer(c);
    for (const k of ['firstName', 'lastName']) if (typeof c.body[k] === 'string' && c.body[k].trim()) u[k] = c.body[k].trim();
    if (c.body.sizes) u.sizes = { ...u.sizes, ...c.body.sizes };
    if (c.body.preferences) u.preferences = { ...u.preferences, ...c.body.preferences };
    return customerOut(u);
  });
  api.post('/me/email', (c) => {
    const u = customer(c);
    const b = need(c.body, 'email', 'password');
    if (b.password !== u.password) fail(401, 'invalid_credentials', 'That password isn’t right.', { fields: { password: ['Incorrect password.'] } });
    const address = checkEmail(b.email);
    if (findUserByEmail(address)) fail(422, 'email_taken', 'That email is already in use.', { fields: { email: ['Already registered.'] } });
    email(address, 'Confirm your new email address', { token: makeToken('verify', u.id, { newEmail: address }) });
  });
  api.post('/me/password', (c) => {
    const u = customer(c);
    const b = need(c.body, 'currentPassword', 'newPassword');
    if (b.currentPassword !== u.password) fail(401, 'invalid_credentials', 'Your current password isn’t right.', { fields: { currentPassword: ['Incorrect password.'] } });
    checkPassword(b.newPassword, 'newPassword');
    u.password = b.newPassword;
    for (const [id, s] of Object.entries(db.sessions)) if (s.userId === u.id && id !== c.cookies.sessionid) delete db.sessions[id];
  });

  const setDefault = (u, a) => { if (a.isDefault || u.addresses.length === 1) u.addresses.forEach((x) => (x.isDefault = x === a)); };
  api.get('/me/addresses', (c) => ({ results: customer(c).addresses }));
  api.post('/me/addresses', (c) => {
    const u = customer(c);
    const a = { id: newId(), ...cleanAddress(c.body), isDefault: !!c.body.isDefault };
    u.addresses.push(a);
    setDefault(u, a);
    c.status = 201;
    return a;
  });
  api.patch('/me/addresses/:id', (c) => {
    const u = customer(c);
    const a = u.addresses.find((x) => x.id === c.params.id) || fail(404, 'not_found', 'No such address.');
    Object.assign(a, cleanAddress({ ...a, ...c.body }), { isDefault: c.body.isDefault ?? a.isDefault });
    setDefault(u, a);
    return a;
  });
  api.delete('/me/addresses/:id', (c) => {
    const u = customer(c);
    if (!u.addresses.some((x) => x.id === c.params.id)) fail(404, 'not_found', 'No such address.');
    u.addresses = u.addresses.filter((x) => x.id !== c.params.id);
    if (u.addresses.length && !u.addresses.some((x) => x.isDefault)) u.addresses[0].isDefault = true;
  });

  const myOrder = (c) => { const u = customer(c); const o = findOrder(c.params.number); if (o.userId !== u.id) fail(404, 'not_found', 'No such order.'); return o; };
  api.get('/me/orders', (c) => {
    const u = customer(c);
    const pg = page(db.orders.filter((o) => o.userId === u.id).sort((a, b) => b.placedAt.localeCompare(a.placedAt)), c.q('cursor'), Math.min(Number(c.q('limit', 10)) || 10, 50));
    return { ...pg, results: pg.results.map((o) => orderOut(o)) };
  });
  api.get('/me/orders/:number', (c) => orderOut(myOrder(c)));
  api.post('/me/orders/:number/return', (c) => {
    const o = myOrder(c);
    if (o.fulfilmentStatus !== 'delivered') fail(409, 'not_allowed', 'Only delivered orders can be returned.');
    if (Date.now() - new Date(o.updatedAt).getTime() > 30 * 864e5) fail(422, 'return_window_closed', 'Returns close 30 days after delivery.');
    o.events.unshift({ kind: 'return_requested', title: 'Return requested', detail: c.body.reason || 'No reason given', actor: null, at: now() });
    email(o.email, `Your return label (${o.number})`);
    c.status = 201;
    return { returnId: `RT-${o.number.slice(3)}`, instructions: 'Print the label we emailed you, pack the items and drop the parcel at any UPS point within 14 days.', labelUrl: 'https://example.com/returns/label.pdf' };
  });
  api.post('/me/export', (c) => { email(customer(c).email, 'Your data export is ready'); c.status = 202; return { message: 'We’ll email you a copy of your data shortly.' }; });
  api.delete('/me', (c) => {
    const u = customer(c);
    if (need(c.body, 'password').password !== u.password) fail(401, 'invalid_credentials', 'That password isn’t right.');
    db.orders.filter((o) => o.userId === u.id).forEach((o) => (o.userId = null));
    db.users.splice(db.users.indexOf(u), 1);
    endSession(c);
  });

  /* ---- Wishlist ----------------------------------------------------------- */

  api.get('/me/wishlist', (c) => wishlistOut(customer(c)));
  api.put('/me/wishlist/:slug', (c) => { const u = customer(c); const p = findProduct(c.params.slug); if (!u.wishlist.includes(p.id)) u.wishlist.unshift(p.id); return wishlistOut(u); });
  api.delete('/me/wishlist/:slug', (c) => { const u = customer(c); const p = findProduct(c.params.slug); u.wishlist = u.wishlist.filter((id) => id !== p.id); return wishlistOut(u); });
  api.post('/me/wishlist/merge', (c) => {
    const u = customer(c);
    for (const slug of c.body.slugs || []) { const p = db.products.find((x) => x.slug === slug); if (p && !u.wishlist.includes(p.id)) u.wishlist.push(p.id); }
    return wishlistOut(u);
  });

  /* ---- Other -------------------------------------------------------------- */

  api.post('/newsletter', (c) => { const address = checkEmail(need(c.body, 'email').email); if (!db.newsletter.some((n) => n.email === address)) db.newsletter.push({ email: address, source: c.body.source || 'footer', at: now() }); });
  api.post('/contact', (c) => { const b = need(c.body, 'name', 'email', 'message'); checkEmail(b.email); db.contacts.push({ ...b, at: now() }); c.status = 201; return { message: 'Thanks. We reply within one working day.' }; });
  api.get('/config', () => ({
    currency: CURRENCY, freeShippingThreshold: money(db.shippingMethods.find((m) => m.id === 'standard').freeOver), countries: db.settings.countries,
    maxPerLine: 10, lowStockAt: db.settings.general.lowStockAt, payment: { provider: 'mock', publishableKey: 'pk_mock_sorrel' },
  }));

}

export { attachSession };
