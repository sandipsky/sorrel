// Orders: placing one from a bag, the state machine staff drive, and the pretend payment gateway.
import { db, email, money, now } from './db.js';
import { CONFIG, fail, newId, newToken } from './http.js';
import { lineOut, totals, totalsOut } from './cart.js';

export const findOrder = (ref) => {
  const number = String(ref).toUpperCase().startsWith('SR-') ? String(ref).toUpperCase() : `SR-${ref}`;
  const o = db.orders.find((x) => x.number === number);
  if (!o) fail(404, 'not_found', 'No such order.');
  return o;
};
const event = (o, kind, title, detail, actor = null) => { o.events.unshift({ kind, title, detail, actor, at: now() }); o.updatedAt = now(); };
const usd = (amount) => `$${(amount / 100).toFixed(2)}`;
const restock = (o) => o.lines.forEach((l) => { const v = db.variants.find((x) => x.id === l.variantId); if (v) v.stock += l.quantity; });
const isCod = (o) => o.payment.method === 'cod';

/* ---- The state machine ------------------------------------------------------
   payment     pending → paid → refunded        (or pending → failed)
   fulfilment  unfulfilled → shipped → delivered → returned   (or unfulfilled → cancelled)
   Cash-on-delivery orders may ship while payment is still pending. */
export const ACTIONS = {
  pay: {
    permission: 'orders.manage',
    can: (o) => o.paymentStatus === 'pending' && o.fulfilmentStatus !== 'cancelled',
    apply(o) { o.paymentStatus = o.payment.status = 'paid'; },
    event: () => ['Payment received', 'Marked as paid by staff'],
    mail: 'Your payment was received',
  },
  ship: {
    permission: 'orders.fulfil',
    can: (o) => o.fulfilmentStatus === 'unfulfilled' && (o.paymentStatus === 'paid' || (isCod(o) && o.paymentStatus === 'pending')),
    apply(o, d) { o.fulfilmentStatus = 'shipped'; o.tracking = { carrier: d.carrier || 'UPS', number: d.trackingNumber || '1Z84A2F003', url: `https://example.com/track/${d.trackingNumber || '1Z84A2F003'}` }; },
    event: (o) => ['Marked as shipped', `${o.tracking.carrier} · tracking ${o.tracking.number}`],
    mail: 'Your order is on its way',
  },
  deliver: {
    permission: 'orders.fulfil',
    can: (o) => o.fulfilmentStatus === 'shipped',
    apply(o) { o.fulfilmentStatus = 'delivered'; },
    event: () => ['Delivered', 'Confirmed by staff'],
  },
  receive_return: {
    permission: 'orders.fulfil',
    can: (o) => o.fulfilmentStatus === 'delivered',
    apply(o, d) { o.fulfilmentStatus = 'returned'; if (d.restock !== false) restock(o); },
    event: (o, d) => ['Return received', d.restock === false ? 'Items not put back into stock' : 'Items checked and put back into stock'],
  },
  refund: {
    permission: 'orders.refund',
    can: (o) => o.paymentStatus === 'paid' && o.fulfilmentStatus !== 'shipped',
    apply(o) { o.paymentStatus = o.payment.status = 'refunded'; if (o.fulfilmentStatus === 'unfulfilled') { o.fulfilmentStatus = 'cancelled'; restock(o); } },
    event: (o) => [`Refunded ${usd(o.totals.total)}`, 'To the original payment method'],
    mail: 'Your refund is on its way',
  },
  cancel: {
    permission: 'orders.refund',
    can: (o) => o.fulfilmentStatus === 'unfulfilled' && ['pending', 'paid'].includes(o.paymentStatus),
    apply(o) { const paid = o.paymentStatus === 'paid'; o.fulfilmentStatus = 'cancelled'; if (paid) o.paymentStatus = o.payment.status = 'refunded'; restock(o); o.state = { paid }; },
    event: (o) => ['Order cancelled', o.state?.paid ? `Refunded ${usd(o.totals.total)} and stock released` : 'No payment was taken; stock released'],
    mail: 'Your order was cancelled',
  },
};
export const allowedActions = (o, permissions) => Object.keys(ACTIONS).filter((k) => ACTIONS[k].can(o) && (!permissions || permissions.includes(ACTIONS[k].permission)));

export function runAction(o, key, data = {}, actor = null) {
  const a = ACTIONS[key];
  if (!a) fail(404, 'not_found', `There is no order action called "${key}".`);
  if (!a.can(o)) fail(409, 'not_allowed', `An order that is ${o.paymentStatus} and ${o.fulfilmentStatus} can’t be changed with "${key}".`);
  a.apply(o, data);
  const [title, detail] = a.event(o, data);
  delete o.state;
  event(o, key, title, detail + (data.notifyCustomer !== false && a.mail ? ' — customer emailed' : ''), actor);
  if (data.notifyCustomer !== false && a.mail) email(o.email, `${a.mail} (${o.number})`);
  return o;
}

/** What the order is waiting for, in words. Mirrors the admin mockup's Status card. */
export const stage = (o) =>
  o.fulfilmentStatus === 'cancelled' ? { label: 'Closed', text: o.paymentStatus === 'failed' ? 'The payment failed, so the order was cancelled automatically.' : 'This order was cancelled. Nothing more to do.' }
  : o.fulfilmentStatus === 'returned' ? (o.paymentStatus === 'refunded' ? { label: 'Closed', text: 'Returned and refunded. Nothing more to do.' } : { label: 'Refund due', text: 'The return has arrived. Refund the customer to close the order.' })
  : o.paymentStatus === 'pending' && !isCod(o) ? { label: 'Awaiting payment', text: 'Don’t ship until the payment arrives.' }
  : o.paymentStatus === 'refunded' ? { label: 'Closed', text: 'Refunded. Nothing more to do.' }
  : o.fulfilmentStatus === 'unfulfilled' ? { label: 'Ready to fulfil', text: isCod(o) ? 'Cash on delivery. Pack it and collect payment at the door.' : 'Paid and waiting to be packed.' }
  : o.fulfilmentStatus === 'shipped' ? { label: 'In transit', text: 'With the courier. It moves to Delivered when tracking confirms it.' }
  : { label: 'Completed', text: 'Delivered. The customer has 30 days to return it.' };

/** The single status a customer sees, derived from the two stored ones. */
export const customerStatus = (o) =>
  o.paymentStatus === 'refunded' ? 'refunded'
  : o.fulfilmentStatus === 'cancelled' || o.paymentStatus === 'failed' ? 'cancelled'
  : o.fulfilmentStatus === 'returned' ? 'delivered'
  : o.fulfilmentStatus === 'shipped' ? 'shipped'
  : o.fulfilmentStatus === 'delivered' ? 'delivered'
  : o.paymentStatus === 'pending' && !isCod(o) ? 'pending_payment'
  : 'confirmed';

const lineSnapshotOut = (l) => ({ ...l, unitPrice: money(l.unitPrice), compareAtPrice: l.compareAt ? money(l.compareAt) : null, lineTotal: money(l.lineTotal), compareAt: undefined });
const orderTotalsOut = (t) => totalsOut({ ...t, taxIsEstimate: false, freeShippingRemaining: 0 });

/** The order as a customer sees it. */
export function orderOut(o, { withToken = false } = {}) {
  return {
    id: o.id, number: o.number, status: customerStatus(o), email: o.email, customerId: o.userId,
    lines: o.lines.map(lineSnapshotOut), shippingAddress: o.shippingAddress, billingAddress: o.billingAddress,
    shippingMethod: { ...o.shippingMethod, price: money(o.shippingMethod.price) },
    payment: { method: o.payment.method, status: o.payment.status, brand: o.payment.brand, last4: o.payment.last4, failureReason: o.payment.failureReason || null },
    totals: orderTotalsOut(o.totals), promoCode: o.discountCode, tracking: o.tracking,
    timeline: o.events.filter((e) => !e.staffOnly).map((e) => ({ kind: e.kind, title: e.title, at: e.at })),
    canReturn: o.fulfilmentStatus === 'delivered' && o.paymentStatus === 'paid',
    placedAt: o.placedAt, ...(withToken ? { guestToken: o.guestToken } : {}),
  };
}

/** The order as staff see it: both statuses, the actions allowed now, notes and the full timeline. */
export function orderAdminOut(o, permissions, { full = true } = {}) {
  const u = db.users.find((x) => x.id === o.userId);
  const seePeople = !permissions || permissions.includes('customers.view');
  const base = {
    id: o.id, number: o.number, placedAt: o.placedAt, updatedAt: o.updatedAt, paymentStatus: o.paymentStatus, fulfilmentStatus: o.fulfilmentStatus,
    customer: { id: o.userId, name: `${o.shippingAddress.firstName} ${o.shippingAddress.lastName}`, email: seePeople ? o.email : null, isGuest: !u },
    itemCount: o.totals.itemCount, total: money(o.totals.total), shippingMethod: o.shippingMethod.name, paymentMethod: o.payment.method,
  };
  if (!full) return base;
  const history = db.orders.filter((x) => x.email === o.email && !['cancelled'].includes(x.fulfilmentStatus));
  return {
    ...base, stage: stage(o), allowedActions: allowedActions(o, permissions),
    customer: { ...base.customer, phone: seePeople ? o.shippingAddress.phone : null, orderCount: history.length, totalSpent: money(history.reduce((s, x) => s + x.totals.total, 0)) },
    lines: o.lines.map(lineSnapshotOut), totals: orderTotalsOut(o.totals), promoCode: o.discountCode,
    shippingAddress: o.shippingAddress, billingAddress: o.billingAddress,
    payment: { method: o.payment.method, status: o.payment.status, brand: o.payment.brand, last4: o.payment.last4, gatewayReference: o.payment.gatewayReference },
    tracking: o.tracking, timeline: o.events, notes: o.notes, giftNote: o.giftNote || '', orderNote: o.orderNote || '',
  };
}

/* ---- Placing an order ------------------------------------------------------ */

export const paymentMethods = () => [
  ['card', 'Credit or debit card', 'Visa, Mastercard, Amex'], ['paypal', 'PayPal', 'You’ll be taken to PayPal to pay'],
  ['wallet', 'Apple Pay / Google Pay', 'Pay with your device'], ['cod', 'Cash on delivery', 'Pay the courier when it arrives'],
].filter(([id]) => db.settings.payments[id]).map(([id, label, description]) => ({ id, label, description }));

/** What the browser must do next to pay for this order. */
function nextStep(o, c, returnUrl) {
  const p = o.payment;
  if (p.method === 'cod') return { type: 'confirmed' };
  if (p.method === 'card') return { type: 'client_secret', provider: 'mock', clientSecret: p.clientSecret, confirmUrl: `${c.baseUrl}/mock-gateway/confirm` };
  return { type: 'redirect', provider: 'mock', url: `${c.baseUrl}/mock-gateway/pay?secret=${p.clientSecret}&returnUrl=${encodeURIComponent(returnUrl || '')}` };
}

export function placeOrder(c, cart, { paymentMethod, returnUrl }, key) {
  if (!key) fail(400, 'validation_error', 'Send an Idempotency-Key header (a UUID) with this request.', { fields: { 'Idempotency-Key': ['This header is required.'] } });
  const done = db.idempotency[key] && db.orders.find((o) => o.number === db.idempotency[key]);
  if (done) return { order: orderOut(done, { withToken: true }), next: nextStep(done, c, returnUrl) }; // same key, same order
  if (!cart.lines.length) fail(409, 'cart_empty', 'Your bag is empty.');
  const missing = {};
  if (!cart.email) missing.contact = ['Add an email address.'];
  if (!cart.shippingAddress) missing.address = ['Add a delivery address.'];
  if (!cart.shippingMethodId) missing.shippingMethod = ['Choose a delivery method.'];
  if (Object.keys(missing).length) fail(409, 'checkout_incomplete', 'Finish the earlier checkout steps first.', { fields: missing });
  if (!paymentMethods().some((m) => m.id === paymentMethod)) fail(422, 'payment_method_unavailable', 'That payment method isn’t available.', { fields: { paymentMethod: ['Choose another method.'] } });

  // Stock is checked and taken in one go, so two orders can't both get the last unit
  const short = {};
  const lines = cart.lines.map((l) => {
    const v = db.variants.find((x) => x.id === l.variantId);
    if (!v || v.stock < l.quantity) short[l.id] = [`${v?.stock || 0} left`];
    return { l, v, out: lineOut(l) };
  });
  if (Object.keys(short).length) fail(409, 'out_of_stock', 'Some items in your bag are no longer available in that quantity.', { fields: short });
  const t = totals(cart);
  lines.forEach(({ l, v }) => (v.stock -= l.quantity));

  const method = db.shippingMethods.find((m) => m.id === cart.shippingMethodId);
  const number = `SR-${db.meta.orderSeq++}`;
  const order = {
    id: newId(), number, userId: cart.userId, email: cart.email, paymentStatus: 'pending', fulfilmentStatus: 'unfulfilled',
    lines: lines.map(({ l, v, out }) => ({ id: l.id, variantId: v.id, productId: out.productId, productSlug: out.productSlug, name: out.name, colorName: out.colorName, size: out.size, sku: out.sku, image: out.image, quantity: l.quantity, unitPrice: v.price, compareAt: v.compareAt, lineTotal: v.price * l.quantity })),
    shippingAddress: cart.shippingAddress, billingAddress: cart.billingAddress || cart.shippingAddress,
    shippingMethod: { id: method.id, name: method.name, description: method.description, price: t.shipping },
    discountCode: cart.promoCode, giftNote: cart.giftNote, orderNote: cart.orderNote,
    totals: { subtotal: t.subtotal, discount: t.discount, shipping: t.shipping, tax: t.tax, fees: t.fees, total: t.total, itemCount: t.itemCount },
    payment: { id: newId(), method: paymentMethod, provider: 'mock', status: 'pending', brand: null, last4: null, gatewayReference: `mock_${newToken().slice(0, 16)}`, clientSecret: `mock_secret_${newToken().slice(0, 24)}` },
    tracking: null, guestToken: newToken(), events: [], notes: [], placedAt: now(), updatedAt: now(),
  };
  event(order, 'placed', 'Order placed', `Online store, ${cart.userId ? 'signed-in customer' : 'guest checkout'}`);
  db.orders.unshift(order);
  db.idempotency[key] = number;
  if (cart.promoCode) { const d = db.discounts.find((x) => x.code === cart.promoCode); if (d) d.timesUsed += 1; }
  cart.status = 'ordered';
  if (!cart.userId) c.clearCookie('cart');
  if (paymentMethod === 'cod') { event(order, 'confirmed', 'Order confirmed', 'Cash on delivery'); email(order.email, `Order confirmed (${number})`, { orderNumber: number, guestToken: order.guestToken }); }
  return { order: orderOut(order, { withToken: true }), next: nextStep(order, c, returnUrl) };
}

/** Starts a fresh payment on an order whose payment failed. */
export function retryPayment(c, o, { paymentMethod, returnUrl }) {
  if (o.paymentStatus !== 'failed' && o.paymentStatus !== 'pending') fail(409, 'not_allowed', 'This order doesn’t need paying.');
  if (!paymentMethods().some((m) => m.id === paymentMethod)) fail(422, 'payment_method_unavailable', 'That payment method isn’t available.');
  const short = o.lines.filter((l) => o.fulfilmentStatus === 'cancelled' && (db.variants.find((v) => v.id === l.variantId)?.stock || 0) < l.quantity);
  if (short.length) fail(409, 'out_of_stock', 'Some items have sold out since the first attempt.');
  if (o.fulfilmentStatus === 'cancelled') o.lines.forEach((l) => { const v = db.variants.find((x) => x.id === l.variantId); if (v) v.stock -= l.quantity; });
  Object.assign(o, { paymentStatus: 'pending', fulfilmentStatus: 'unfulfilled' });
  Object.assign(o.payment, { method: paymentMethod, status: 'pending', failureReason: null, clientSecret: `mock_secret_${newToken().slice(0, 24)}`, gatewayReference: `mock_${newToken().slice(0, 16)}` });
  event(o, 'retry', 'Payment retried', `With ${paymentMethod}`);
  return { order: orderOut(o, { withToken: true }), next: nextStep(o, c, returnUrl) };
}

/* ---- The pretend gateway ---------------------------------------------------
   The browser "pays" at /mock-gateway/…, and a moment later the gateway's webhook lands here.
   That delay is deliberate: the storefront has to poll the order status, as it will in production. */

export function applyWebhook({ id = newId(), type, gatewayReference, brand, last4, reason }) {
  if (db.webhookEvents.includes(id)) return { duplicate: true }; // a repeated event is ignored
  db.webhookEvents.push(id);
  const o = db.orders.find((x) => x.payment.gatewayReference === gatewayReference);
  if (!o) return { unknown: true };
  if (type === 'payment.succeeded' && o.paymentStatus === 'pending') {
    Object.assign(o.payment, { status: 'paid', brand: brand || o.payment.brand, last4: last4 || o.payment.last4 });
    o.paymentStatus = 'paid';
    event(o, 'pay', 'Payment captured', o.payment.last4 ? `Card ending ${o.payment.last4}, verified by the bank` : `Paid with ${o.payment.method}`);
    email(o.email, `Order confirmed (${o.number})`, { orderNumber: o.number, guestToken: o.guestToken });
  } else if (type === 'payment.failed' && o.paymentStatus === 'pending') {
    Object.assign(o.payment, { status: 'failed', failureReason: reason || 'Your bank declined the payment.' });
    Object.assign(o, { paymentStatus: 'failed', fulfilmentStatus: 'cancelled' });
    restock(o);
    event(o, 'payment_failed', 'Payment failed', o.payment.failureReason);
  }
  return { order: o.number, paymentStatus: o.paymentStatus };
}

export function gatewayPay(secret, { cardNumber = '', outcome } = {}, onDone = () => {}) {
  const o = db.orders.find((x) => x.payment.clientSecret === secret);
  if (!o) fail(404, 'not_found', 'Unknown client secret.');
  if (o.paymentStatus !== 'pending') return o;
  const digits = String(cardNumber).replace(/\D/g, '');
  const declined = outcome === 'fail' || (!outcome && digits.endsWith('0002')); // the mockup's "card ending 0002 declines" rule
  const hook = declined
    ? { type: 'payment.failed', gatewayReference: o.payment.gatewayReference, reason: 'Your bank declined the payment. Try another card.' }
    : { type: 'payment.succeeded', gatewayReference: o.payment.gatewayReference, brand: o.payment.method === 'card' ? (digits.startsWith('5') ? 'mastercard' : digits.startsWith('3') ? 'amex' : 'visa') : null, last4: o.payment.method === 'card' ? digits.slice(-4) || '4242' : null };
  o.payment.status = 'processing';
  const land = () => { applyWebhook(hook); onDone(); };
  if (CONFIG.webhookDelay > 0) setTimeout(land, CONFIG.webhookDelay); else land();
  return o;
}
