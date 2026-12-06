// The bag: found by cookie or signed-in customer, with totals worked out on every response.
import { db, money, now } from './db.js';
import { fail, newId } from './http.js';
import { bySlug, category, colour } from './catalog.js';

const MAX_PER_LINE = 10;

/** The current bag. With create=false a guest who never added anything gets a blank, unsaved one. */
export function getCart(c, { create = false } = {}) {
  let cart = c.user ? Object.values(db.carts).find((x) => x.userId === c.user.id && x.status === 'open') : db.carts[c.cookies.cart];
  if (cart && cart.status !== 'open') cart = null;
  if (!cart) {
    cart = { id: newId(), userId: c.user?.id || null, status: 'open', lines: [], email: c.user?.email || null, marketing: false, shippingAddress: null, billingAddress: null, shippingMethodId: null, promoCode: null, giftNote: '', orderNote: '', updatedAt: now() };
    if (create) {
      db.carts[cart.id] = cart;
      if (!c.user) c.setCookie('cart', cart.id);
    }
  }
  return cart;
}

/** When a guest signs in, their bag's lines move into the customer's saved bag. */
export function mergeGuestCart(c, user) {
  const guest = db.carts[c.cookies.cart];
  if (!guest || guest.userId || guest.status !== 'open') return;
  const saved = Object.values(db.carts).find((x) => x.userId === user.id && x.status === 'open');
  if (!saved) { guest.userId = user.id; guest.email = guest.email || user.email; }
  else {
    for (const l of guest.lines) {
      const v = db.variants.find((x) => x.id === l.variantId);
      const mine = saved.lines.find((x) => x.variantId === l.variantId);
      if (mine) mine.quantity = Math.min(mine.quantity + l.quantity, MAX_PER_LINE, v.stock);
      else saved.lines.push(l);
    }
    delete db.carts[guest.id];
  }
  c.clearCookie('cart');
}

/** Why a code can't be used, as an API error; or the discount if it can. */
export function checkPromo(code, cart, subtotal) {
  const d = db.discounts.find((x) => x.code === String(code).trim().toUpperCase());
  const t = now();
  if (!d || !d.isActive) fail(422, 'promo_invalid', 'That code isn’t valid.');
  if (d.startsAt && t < d.startsAt) fail(422, 'promo_not_started', `That code starts on ${d.startsAt.slice(0, 10)}.`);
  if (d.endsAt && t > d.endsAt) fail(422, 'promo_expired', 'That code has expired.');
  if (d.usageLimit && d.timesUsed >= d.usageLimit) fail(422, 'promo_used_up', 'That code has been fully used.');
  if (d.oncePerCustomer && cart.email && db.orders.some((o) => o.email === cart.email && o.discountCode === d.code && o.fulfilmentStatus !== 'cancelled')) fail(422, 'promo_already_used', 'You have already used that code.');
  if (subtotal < d.minimumSubtotal) fail(422, 'promo_minimum', `Add $${((d.minimumSubtotal - subtotal) / 100).toFixed(2)} more to use that code.`);
  if (d.categorySlug && !eligible(cart, d).length) fail(422, 'promo_not_applicable', 'Nothing in your bag qualifies for that code.');
  return d;
}
const eligible = (cart, d) => cart.lines.filter((l) => {
  const p = db.products.find((x) => x.id === db.variants.find((v) => v.id === l.variantId)?.productId);
  return p && (!d.categorySlug || category(p.categoryId).slug === d.categorySlug);
});

/** Every figure the bag, checkout and order show comes from here. Amounts are in cents. */
export function totals(cart) {
  const priced = cart.lines.map((l) => ({ l, v: db.variants.find((x) => x.id === l.variantId) })).filter((x) => x.v);
  const subtotal = priced.reduce((s, { l, v }) => s + v.price * l.quantity, 0);
  let discount = 0;
  let freeShipping = false;
  let d = null;
  if (cart.promoCode) {
    try { d = checkPromo(cart.promoCode, cart, subtotal); } catch (e) { cart.promoCode = null; } // a code that stopped applying is dropped
  }
  if (d) {
    const base = d.categorySlug ? eligible(cart, d).reduce((s, l) => s + db.variants.find((v) => v.id === l.variantId).price * l.quantity, 0) : subtotal;
    if (d.kind === 'percentage') discount = Math.round((base * d.value) / 100);
    if (d.kind === 'fixed') discount = Math.min(d.value, base);
    if (d.kind === 'free_shipping') freeShipping = true;
  }
  const net = subtotal - discount;
  const method = db.shippingMethods.find((m) => m.id === cart.shippingMethodId);
  const threshold = db.shippingMethods.find((m) => m.id === 'standard').freeOver;
  let shipping = method ? method.price : null;
  if (method && ((method.freeOver && subtotal >= method.freeOver) || (freeShipping && method.id === 'standard') || !priced.length)) shipping = 0;
  const tax = Math.round(net * db.settings.taxes.rate);
  const fees = [];
  const total = net + (shipping || 0) + tax;
  return { subtotal, discount, shipping, tax, taxIsEstimate: !cart.shippingAddress, fees, total, itemCount: priced.reduce((s, { l }) => s + l.quantity, 0), freeShippingRemaining: Math.max(threshold - subtotal, 0) };
}
export const totalsOut = (t) => ({ ...t, subtotal: money(t.subtotal), discount: money(t.discount), shipping: t.shipping === null ? null : money(t.shipping), tax: money(t.tax), fees: t.fees.map((f) => ({ label: f.label, amount: money(f.amount) })), total: money(t.total), freeShippingRemaining: money(t.freeShippingRemaining) });

/** A bag line as the API sends it, built from the live variant. */
export function lineOut(l) {
  const v = db.variants.find((x) => x.id === l.variantId);
  const p = db.products.find((x) => x.id === v.productId);
  const notice = v.stock === 0 ? 'sold_out' : v.price !== l.unitPriceSeen ? 'price_changed' : v.stock <= db.settings.general.lowStockAt ? 'low_stock' : null;
  return {
    id: l.id, variantId: v.id, productId: p.id, productSlug: p.slug, name: p.name, colorName: colour(v.colorId).name, size: v.size, sku: v.sku,
    image: p.images[0] ? (({ id, colorId, ...i }) => i)(p.images[0]) : null, quantity: l.quantity, unitPrice: money(v.price), compareAtPrice: v.compareAt ? money(v.compareAt) : null,
    lineTotal: money(v.price * l.quantity), maxQuantity: Math.min(MAX_PER_LINE, v.stock), notice,
  };
}

export function cartOut(cart) {
  const t = totals(cart);
  const method = db.shippingMethods.find((m) => m.id === cart.shippingMethodId);
  return {
    id: cart.id, lines: cart.lines.map(lineOut), promoCode: cart.promoCode, giftNote: cart.giftNote, orderNote: cart.orderNote,
    email: cart.email, shippingAddress: cart.shippingAddress, billingAddress: cart.billingAddress, shippingMethod: method ? methodOut(method, t.subtotal, cart) : null,
    totals: totalsOut(t), updatedAt: cart.updatedAt,
  };
}

export function methodOut(m, subtotal, cart) {
  const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const free = (m.freeOver && subtotal >= m.freeOver) || (m.id === 'standard' && cart?.promoCode && db.discounts.find((d) => d.code === cart.promoCode)?.kind === 'free_shipping');
  return { id: m.id, name: m.name, description: m.description, price: money(free ? 0 : m.price), estimatedDelivery: { from: day(m.minDays), to: day(m.maxDays) } };
}

const stockFor = (variantId) => {
  const v = db.variants.find((x) => x.id === variantId && x.active);
  if (!v) fail(404, 'not_found', 'No such variant.', { fields: { variantId: ['Unknown variant.'] } });
  return v;
};
const checkQty = (v, quantity) => {
  if (!Number.isInteger(quantity) || quantity < 1) fail(400, 'validation_error', 'Check the highlighted fields.', { fields: { quantity: ['Enter a whole number of 1 or more.'] } });
  if (v.stock === 0) fail(409, 'out_of_stock', `Size ${v.size} has just sold out.`, { fields: { variantId: ['0 left'] } });
  if (quantity > v.stock) fail(409, 'out_of_stock', `Only ${v.stock} left in size ${v.size}.`, { fields: { quantity: [`${v.stock} left`] } });
  if (quantity > MAX_PER_LINE) fail(400, 'validation_error', `You can buy up to ${MAX_PER_LINE} of one item.`, { fields: { quantity: [`At most ${MAX_PER_LINE}.`] } });
};
const touch = (cart) => { cart.updatedAt = now(); return cartOut(cart); };

export const ops = {
  add(cart, variantId, quantity = 1) {
    const v = stockFor(variantId);
    const line = cart.lines.find((l) => l.variantId === v.id);
    checkQty(v, (line?.quantity || 0) + quantity);
    if (line) line.quantity += quantity;
    else cart.lines.push({ id: newId(), variantId: v.id, quantity, unitPriceSeen: v.price });
    return touch(cart);
  },
  update(cart, lineId, { quantity, variantId }) {
    const line = cart.lines.find((l) => l.id === lineId);
    if (!line) fail(404, 'not_found', 'That item is no longer in your bag.');
    const v = stockFor(variantId || line.variantId);
    const other = cart.lines.find((l) => l.variantId === v.id && l !== line);
    const qty = (quantity ?? line.quantity) + (other?.quantity || 0);
    checkQty(v, qty);
    if (other) cart.lines = cart.lines.filter((l) => l !== other); // changing to a size already in the bag merges the two lines
    Object.assign(line, { variantId: v.id, quantity: qty, unitPriceSeen: v.price });
    return touch(cart);
  },
  remove(cart, lineId) {
    if (!cart.lines.some((l) => l.id === lineId)) fail(404, 'not_found', 'That item is no longer in your bag.');
    cart.lines = cart.lines.filter((l) => l.id !== lineId);
    return touch(cart);
  },
  promo(cart, code) {
    cart.promoCode = code ? checkPromo(code, cart, totals({ ...cart, promoCode: null }).subtotal).code : null;
    return touch(cart);
  },
  touch,
};

export { bySlug };
