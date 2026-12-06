// Staff API — /api/v1/admin/…   (docs/API_ENDPOINTS.md, section 3)
import { db, email, money, now, cents, slugify, PASSWORDS, ROLES } from './db.js';
import { fail, invalid, need, newId, newToken } from './http.js';
import { endSession, findUserByEmail, staff, staffOut, startSession } from './auth.js';
import { card, category, colour, findProduct, summary, variantsOf } from './catalog.js';
import { ACTIONS, findOrder, orderAdminOut, runAction } from './orders.js';

/** Page-number paging for staff lists, with the tab counts alongside. */
function paged(c, rows, counts) {
  const pageSize = Math.min(Math.max(Number(c.q('pageSize', 25)) || 25, 1), 100);
  const pageNo = Math.max(Number(c.q('page', 1)) || 1, 1);
  return { results: rows.slice((pageNo - 1) * pageSize, pageNo * pageSize), count: rows.length, page: pageNo, pageSize, ...(counts ? { counts } : {}) };
}
const sortBy = (rows, ordering, keys, fallback) => {
  const o = ordering || fallback;
  const desc = o.startsWith('-');
  const get = keys[o.replace(/^-/, '')] || keys[fallback.replace(/^-/, '')];
  return rows.sort((a, b) => { const x = get(a), y = get(b); return (x > y ? 1 : x < y ? -1 : 0) * (desc ? -1 : 1); });
};
const audit = (c, action, model, objectId, before = null, after = null) => {
  db.auditLog.unshift({ id: newId(), actor: `${c.staff.firstName} ${c.staff.lastName}`, actorId: c.staff.id, action, model, objectId, before, after, at: now() });
  db.auditLog.length = Math.min(db.auditLog.length, 500);
};
/** Refuses a save made from a stale copy of the record. */
const checkFresh = (record, body) => {
  if (body.updatedAt && record.updatedAt && body.updatedAt !== record.updatedAt) fail(409, 'conflict', 'Someone else changed this while you were editing. Reload to see their changes.', { currentUpdatedAt: record.updatedAt });
};
const moneyIn = (v, field) => { const n = typeof v === 'object' && v ? v.amount : v; if (!Number.isInteger(n) || n < 0) invalid({ [field]: ['Send a whole number of cents.'] }); return n; };

const TABS = {
  orders: {
    all: () => true,
    unfulfilled: (o) => o.fulfilmentStatus === 'unfulfilled' && (o.paymentStatus === 'paid' || o.payment.method === 'cod'),
    unpaid: (o) => ['pending', 'failed'].includes(o.paymentStatus),
    shipped: (o) => o.fulfilmentStatus === 'shipped',
    completed: (o) => o.fulfilmentStatus === 'delivered',
    returns: (o) => o.fulfilmentStatus === 'returned',
  },
  products: {
    all: () => true, active: (p) => p.status === 'active', draft: (p) => p.status === 'draft', archived: (p) => p.status === 'archived',
    low: (p) => { const s = summary(p).stock; return s > 0 && s <= 8; }, out: (p) => summary(p).stock === 0,
  },
  customers: { all: () => true, returning: (u) => u.orderCount > 1, new: (u) => u.orderCount <= 1, vip: (u) => u.totalSpent >= 90000 },
  discounts: { all: () => true, active: (d) => discountStatus(d) === 'active', scheduled: (d) => discountStatus(d) === 'scheduled', expired: (d) => ['expired', 'inactive'].includes(discountStatus(d)) },
};
const countTabs = (rows, tabs) => Object.fromEntries(Object.entries(tabs).map(([k, t]) => [k, rows.filter(t).length]));
const discountStatus = (d) => (!d.isActive ? 'inactive' : d.startsAt && now() < d.startsAt ? 'scheduled' : d.endsAt && now() > d.endsAt ? 'expired' : 'active');
const discountOut = (d) => ({ ...d, status: discountStatus(d) });

function productRow(p) {
  const s = summary(p);
  const cat = category(p.categoryId);
  return { id: p.id, slug: p.slug, name: p.name, status: p.status, department: p.department, category: { id: cat.id, slug: cat.slug, name: cat.name }, image: p.images[0] || null, price: money(s.price), compareAtPrice: s.compareAt ? money(s.compareAt) : null, stock: variantsOf(p, true).reduce((n, v) => n + v.stock, 0), variantCount: variantsOf(p, true).length, updatedAt: p.updatedAt };
}
function productEditorOut(p) {
  return {
    ...productRow(p), description: p.description, badge: p.badge, publishedAt: p.publishedAt, details: p.details, sizeGuideId: p.sizeGuideId, seo: p.seo,
    options: { colorIds: p.colorIds, sizes: p.sizes }, images: p.images,
    variants: variantsOf(p, true).map((v) => ({ id: v.id, sku: v.sku, colorId: v.colorId, colorName: colour(v.colorId).name, size: v.size, price: money(v.price), compareAtPrice: v.compareAt ? money(v.compareAt) : null, cost: money(v.cost), stock: v.stock, active: v.active })),
    storefrontUrl: `/product/${p.slug}`,
  };
}
function applyProduct(p, b) {
  for (const k of ['name', 'description', 'department', 'sizeGuideId']) if (b[k] !== undefined) p[k] = b[k];
  if (b.badge !== undefined) p.badge = ['new', 'bestseller'].includes(b.badge) ? b.badge : null;
  if (b.status !== undefined) { if (!['draft', 'active', 'archived'].includes(b.status)) invalid({ status: ['Use draft, active or archived.'] }); p.status = b.status; }
  if (b.categoryId !== undefined) { if (!db.categories.some((x) => x.id === b.categoryId)) invalid({ categoryId: ['Unknown category.'] }); p.categoryId = b.categoryId; }
  if (b.slug !== undefined && b.slug !== p.slug) { const s = slugify(b.slug); if (db.products.some((x) => x.slug === s && x !== p)) invalid({ slug: ['Another product already uses that address.'] }); p.slug = s; }
  if (b.details) p.details = { ...p.details, ...b.details };
  if (b.seo) p.seo = { ...p.seo, ...b.seo };
  if (b.publishedAt !== undefined) p.publishedAt = b.publishedAt;
  if (!String(p.name || '').trim()) invalid({ name: ['Give the product a title.'] });
  p.updatedAt = now();
}

function customerRows() {
  return db.users.filter((u) => !u.isStaff).map((u) => {
    const orders = db.orders.filter((o) => o.userId === u.id && o.fulfilmentStatus !== 'cancelled');
    const a = u.addresses.find((x) => x.isDefault) || u.addresses[0];
    return { id: u.id, name: `${u.firstName} ${u.lastName}`, initials: u.firstName[0] + u.lastName[0], email: u.email, city: a ? `${a.city}, ${a.region}` : '', orderCount: orders.length, totalSpent: orders.reduce((s, o) => s + o.totals.total, 0), lastOrderAt: orders[0]?.placedAt || null, createdAt: u.createdAt, tags: u.tags };
  });
}
const customerRowOut = (r) => ({ ...r, totalSpent: money(r.totalSpent) });

export function admin(app) {
  const api = app.group('/api/v1/admin');
  const any = staff();

  /* ---- Session ------------------------------------------------------------ */

  api.post('/auth/login', (c) => {
    const b = need(c.body, 'email', 'password');
    const u = findUserByEmail(b.email);
    if (!u || !u.isStaff || !u.isActive || u.password !== b.password) fail(401, 'invalid_credentials', 'That email and password don’t match.');
    startSession(c, u, { verified: false });
    return { next: 'verify' };
  });
  api.post('/auth/verify', (c) => {
    const u = c.pendingStaff || c.staff || fail(401, 'not_authenticated', 'Sign in with your email and password first.');
    if (String(need(c.body, 'code').code) !== PASSWORDS.code) fail(401, 'two_step_invalid', 'That code isn’t right. Check your authenticator app and try again.', { fields: { code: ['Incorrect code.'] } });
    startSession(c, u, { verified: true });
    return staffOut(u);
  });
  api.post('/auth/logout', (c) => { endSession(c); });
  api.get('/me', any, (c) => staffOut(c.staff));

  api.get('/notifications', any, () => {
    const toFulfil = db.orders.filter(TABS.orders.unfulfilled).length;
    const failed = db.orders.filter((o) => o.paymentStatus === 'failed').length;
    const low = db.products.filter(TABS.products.low).length;
    const results = [
      toFulfil && { kind: 'orders', title: `${toFulfil} ${toFulfil === 1 ? 'order' : 'orders'} to fulfil`, href: '/orders?tab=unfulfilled' },
      failed && { kind: 'payments', title: `${failed} failed ${failed === 1 ? 'payment' : 'payments'}`, href: '/orders?tab=unpaid' },
      low && { kind: 'stock', title: `${low} ${low === 1 ? 'product is' : 'products are'} running low`, href: '/products?tab=low' },
    ].filter(Boolean);
    return { unread: results.length, results };
  });

  api.get('/search', any, (c) => {
    const q = (c.q('q') || '').trim().toLowerCase();
    if (q.length < 2) return { orders: [], products: [], customers: [] };
    const can = (p) => c.permissions.includes(p);
    return {
      orders: can('orders.view') ? db.orders.filter((o) => `${o.number} ${o.email} ${o.shippingAddress.firstName} ${o.shippingAddress.lastName}`.toLowerCase().includes(q)).slice(0, 5).map((o) => orderAdminOut(o, c.permissions, { full: false })) : [],
      products: can('products.view') ? db.products.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 5).map(productRow) : [],
      customers: can('customers.view') ? customerRows().filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(q)).slice(0, 5).map(customerRowOut) : [],
    };
  });

  /* ---- Dashboard ---------------------------------------------------------- */

  api.get('/dashboard', any, (c) => {
    const days = [7, 14, 30].includes(Number(c.q('days'))) ? Number(c.q('days')) : 14;
    // Sample figures in the mockup's shape; the daily series repeats a two-week pattern
    const pattern = [1840, 2120, 1690, 2380, 2950, 4870, 4210, 3320, 2460, 2210, 2740, 2580, 3160, 1920];
    const end = new Date('2026-12-06T00:00:00Z');
    const series = Array.from({ length: days }, (_, i) => {
      const d = new Date(end.getTime() - (days - 1 - i) * 864e5);
      return { date: d.toISOString().slice(0, 10), netSales: money(pattern[(i + 14 - (days % 14)) % 14] * 100) };
    });
    const net = series.reduce((s, d) => s + d.netSales.amount, 0);
    const orders = Math.round(net / 12327);
    const stockRows = db.products.filter((p) => p.status === 'active').map((p) => ({ p, stock: summary(p).stock }));
    return {
      days,
      kpis: {
        netSales: { value: money(net), change: 12.4, direction: 'up' },
        orders: { value: orders, change: 8.1, direction: 'up' },
        averageOrder: { value: money(Math.round(net / orders)), change: 3.9, direction: 'up' },
        conversionRate: { value: 2.6, change: -0.3, direction: 'down', sessions: Math.round(orders / 0.026) },
      },
      series,
      todo: { toFulfil: db.orders.filter(TABS.orders.unfulfilled).length, paymentsPending: db.orders.filter((o) => o.paymentStatus === 'pending').length, returnsToRefund: db.orders.filter((o) => o.fulfilmentStatus === 'returned' && o.paymentStatus === 'paid').length, lowStock: stockRows.filter((r) => r.stock > 0 && r.stock <= 8).length },
      lowStock: stockRows.filter((r) => r.stock <= 8).sort((a, b) => a.stock - b.stock).slice(0, 5).map((r) => ({ ...productRow(r.p), stock: r.stock })),
      topProducts: [...db.products].sort((a, b) => b.rating.count - a.rating.count).slice(0, 5).map((p, i) => ({ ...productRow(p), unitsSold: 64 - i * 9, revenue: money((64 - i * 9) * summary(p).price) })),
      recentOrders: db.orders.slice(0, 6).map((o) => orderAdminOut(o, c.permissions, { full: false })),
    };
  });

  /* ---- Orders ------------------------------------------------------------- */

  api.get('/orders', staff('orders.view'), (c) => {
    const q = (c.q('q') || '').toLowerCase();
    const tab = TABS.orders[c.q('tab', 'all')] || TABS.orders.all;
    const base = db.orders.filter((o) =>
      (!q || `${o.number} ${o.email} ${o.shippingAddress.firstName} ${o.shippingAddress.lastName}`.toLowerCase().includes(q)) &&
      (!c.q('payment') || o.paymentStatus === c.q('payment')) && (!c.q('fulfilment') || o.fulfilmentStatus === c.q('fulfilment')) &&
      (!c.q('from') || o.placedAt >= c.q('from')) && (!c.q('to') || o.placedAt <= c.q('to') + 'T23:59:59Z'));
    const rows = sortBy(base.filter(tab), c.q('ordering'), { placedAt: (o) => o.placedAt, total: (o) => o.totals.total, number: (o) => o.number }, '-placedAt');
    const out = paged(c, rows, countTabs(base, TABS.orders));
    return { ...out, results: out.results.map((o) => orderAdminOut(o, c.permissions, { full: false })) };
  });

  api.post('/orders/bulk-action', staff('orders.fulfil'), (c) => {
    const b = need(c.body, 'action', 'numbers');
    const a = ACTIONS[b.action] || fail(404, 'not_found', `There is no order action called "${b.action}".`);
    if (!c.permissions.includes(a.permission)) fail(403, 'permission_denied', `Your role can’t run "${b.action}".`);
    const done = [], skipped = [];
    for (const n of b.numbers) {
      const o = db.orders.find((x) => x.number === n || x.number === `SR-${n}`);
      if (!o) skipped.push({ number: n, reason: 'No such order' });
      else if (!a.can(o)) skipped.push({ number: o.number, reason: `It is ${o.paymentStatus} and ${o.fulfilmentStatus}` });
      else { runAction(o, b.action, b.data || {}, staffOut(c.staff).name); audit(c, b.action, 'order', o.number); done.push(o.number); }
    }
    return { done, skipped };
  });

  api.get('/orders/:number', staff('orders.view'), (c) => orderAdminOut(findOrder(c.params.number), c.permissions));

  api.post('/orders/:number/actions/:action', staff('orders.view'), (c) => {
    const o = findOrder(c.params.number);
    const a = ACTIONS[c.params.action] || fail(404, 'not_found', `There is no order action called "${c.params.action}".`);
    if (!c.permissions.includes(a.permission)) fail(403, 'permission_denied', `Your role (${c.staff.role}) can’t run "${c.params.action}".`);
    const before = { paymentStatus: o.paymentStatus, fulfilmentStatus: o.fulfilmentStatus };
    runAction(o, c.params.action, c.body, staffOut(c.staff).name);
    audit(c, c.params.action, 'order', o.number, before, { paymentStatus: o.paymentStatus, fulfilmentStatus: o.fulfilmentStatus });
    return orderAdminOut(o, c.permissions);
  });

  api.post('/orders/:number/notes', staff('orders.view'), (c) => {
    const o = findOrder(c.params.number);
    o.notes.unshift({ id: newId(), body: need(c.body, 'body').body, author: staffOut(c.staff).name, at: now() });
    c.status = 201;
    return orderAdminOut(o, c.permissions);
  });

  api.get('/orders/:number/packing-slip', staff('orders.fulfil'), (c) => {
    const o = findOrder(c.params.number);
    const a = o.shippingAddress;
    c.html(`<!doctype html><meta charset="utf-8"><title>Packing slip ${o.number}</title><body style="font:14px/1.5 system-ui;max-width:640px;margin:40px auto"><h1 style="font-size:20px">Sorrel — packing slip ${o.number}</h1><p>${a.firstName} ${a.lastName}<br>${a.line1} ${a.line2}<br>${a.city}, ${a.region} ${a.postalCode}<br>${a.country}</p><table style="width:100%;border-collapse:collapse">${o.lines.map((l) => `<tr><td style="border-top:1px solid #ccc;padding:8px 0">${l.quantity} × ${l.name}<br><small>${l.colorName} · ${l.size} · ${l.sku}</small></td></tr>`).join('')}</table></body>`);
  });

  /* ---- Products ----------------------------------------------------------- */

  const product = (c) => findProduct(c.params.id, { staff: true });
  const editor = staff('products.edit');
  const viewer = staff('products.view');

  api.get('/categories', viewer, () => ({ results: db.categories }));
  api.get('/colours', viewer, () => ({ results: db.colours }));

  api.get('/products', viewer, (c) => {
    const q = (c.q('q') || '').toLowerCase();
    const tab = TABS.products[c.q('tab', 'all')] || TABS.products.all;
    const base = db.products.filter((p) => (!q || `${p.name} ${p.slug}`.toLowerCase().includes(q)) && (!c.q('category') || category(p.categoryId).slug === c.q('category')) && (!c.q('status') || p.status === c.q('status')));
    const rows = sortBy(base.filter(tab), c.q('ordering'), { name: (p) => p.name, updatedAt: (p) => p.updatedAt, price: (p) => summary(p).price, stock: (p) => summary(p).stock, position: (p) => p.position }, 'position');
    const out = paged(c, rows, countTabs(base, TABS.products));
    return { ...out, results: out.results.map(productRow) };
  });

  api.post('/products', editor, (c) => {
    const b = need(c.body, 'name');
    const p = {
      id: newId(), slug: '', name: b.name, department: 'unisex', categoryId: db.categories[0].id, description: '', badge: null, status: 'draft', position: db.products.length,
      publishedAt: now(), colorIds: [], sizes: [], images: [], details: { materials: [], fit: '', fitScale: 0, care: [], origin: '', styleNumber: '', modelNote: null }, sizeGuideId: null,
      rating: { average: 0, count: 0 }, relatedIds: [], seo: { title: `${b.name} — Sorrel`, description: '' }, updatedAt: now(),
    };
    let slug = slugify(b.slug || b.name), n = 2;
    while (db.products.some((x) => x.slug === slug)) slug = `${slugify(b.slug || b.name)}-${n++}`;
    p.slug = slug;
    applyProduct(p, { ...b, status: 'draft', slug: undefined });
    db.products.push(p);
    audit(c, 'create', 'product', p.id, null, { name: p.name });
    c.status = 201;
    return productEditorOut(p);
  });

  api.post('/products/bulk-action', editor, (c) => {
    const b = need(c.body, 'action', 'ids');
    const status = { activate: 'active', draft: 'draft', archive: 'archived' }[b.action] || invalid({ action: ['Use activate, draft or archive.'] });
    const done = [];
    for (const id of b.ids) { const p = db.products.find((x) => x.id === id || x.slug === id); if (p) { p.status = status; p.updatedAt = now(); done.push(p.id); audit(c, b.action, 'product', p.id); } }
    return { done, skipped: b.ids.length - done.length };
  });

  api.get('/products/:id', viewer, (c) => productEditorOut(product(c)));
  api.patch('/products/:id', editor, (c) => {
    const p = product(c);
    checkFresh(p, c.body);
    const before = { name: p.name, status: p.status };
    applyProduct(p, c.body);
    audit(c, 'update', 'product', p.id, before, { name: p.name, status: p.status });
    return productEditorOut(p);
  });
  api.delete('/products/:id', editor, (c) => { const p = product(c); p.status = 'archived'; p.updatedAt = now(); audit(c, 'archive', 'product', p.id); });
  api.post('/products/:id/duplicate', editor, (c) => {
    const p = product(c);
    const copy = { ...structuredClone(p), id: newId(), slug: `${p.slug}-copy-${newToken().slice(0, 4)}`, name: `${p.name} (copy)`, status: 'draft', position: db.products.length, updatedAt: now(), rating: { average: 0, count: 0 } };
    db.products.push(copy);
    variantsOf(p, true).forEach((v) => db.variants.push({ ...v, id: newId(), productId: copy.id, sku: `${v.sku}-COPY`, stock: 0 }));
    audit(c, 'duplicate', 'product', copy.id);
    c.status = 201;
    return productEditorOut(copy);
  });

  // Images: ask for an upload address, PUT the file there, then confirm
  api.post('/products/:id/media', editor, (c) => {
    const p = product(c);
    const b = need(c.body, 'filename', 'contentType');
    if (!String(b.contentType).startsWith('image/')) invalid({ contentType: ['Only image files can be uploaded.'] });
    if (b.size > 10 * 1024 * 1024) invalid({ size: ['Images must be 10 MB or smaller.'] });
    const mediaId = newId();
    p.pendingMedia = { ...(p.pendingMedia || {}), [mediaId]: b.filename };
    c.status = 201;
    return { mediaId, uploadUrl: `${c.baseUrl}/mock-storage/${mediaId}`, method: 'PUT', headers: { 'Content-Type': b.contentType }, expiresIn: 600 };
  });
  api.post('/products/:id/media/:mediaId/confirm', editor, (c) => {
    const p = product(c);
    if (!p.pendingMedia?.[c.params.mediaId]) fail(404, 'not_found', 'No upload is waiting under that id.');
    delete p.pendingMedia[c.params.mediaId];
    // The mock keeps no files: the new image points at a placeholder photo
    p.images.push({ id: c.params.mediaId, url: c.body.url || `https://picsum.photos/seed/${c.params.mediaId.slice(0, 8)}/1200/1500`, alt: c.body.alt || p.name, width: 1200, height: 1500, colorId: c.body.colorId || null });
    p.updatedAt = now();
    return productEditorOut(p);
  });
  api.put('/products/:id/media/order', editor, (c) => {
    const p = product(c);
    const ids = need(c.body, 'ids').ids;
    if (ids.length !== p.images.length || !ids.every((id) => p.images.some((i) => i.id === id))) invalid({ ids: ['Send every image id exactly once.'] });
    p.images = ids.map((id) => p.images.find((i) => i.id === id));
    p.updatedAt = now();
    return productEditorOut(p);
  });
  api.patch('/products/:id/media/:mediaId', editor, (c) => {
    const p = product(c);
    const i = p.images.find((x) => x.id === c.params.mediaId) || fail(404, 'not_found', 'No such image.');
    if (c.body.alt !== undefined) i.alt = c.body.alt;
    if (c.body.colorId !== undefined) i.colorId = c.body.colorId;
    p.updatedAt = now();
    return productEditorOut(p);
  });
  api.delete('/products/:id/media/:mediaId', editor, (c) => {
    const p = product(c);
    if (!p.images.some((x) => x.id === c.params.mediaId)) fail(404, 'not_found', 'No such image.');
    p.images = p.images.filter((x) => x.id !== c.params.mediaId);
    p.updatedAt = now();
    return productEditorOut(p);
  });

  // Options: the set of colours × sizes. Missing variants are created, removed ones switched off.
  api.put('/products/:id/options', editor, (c) => {
    const p = product(c);
    const b = need(c.body, 'colorIds', 'sizes');
    if (!b.colorIds.every((id) => db.colours.some((x) => x.id === id))) invalid({ colorIds: ['Unknown colour.'] });
    const template = variantsOf(p, true)[0];
    Object.assign(p, { colorIds: b.colorIds, sizes: b.sizes, updatedAt: now() });
    for (const v of variantsOf(p, true)) v.active = b.colorIds.includes(v.colorId) && b.sizes.includes(v.size);
    b.colorIds.forEach((colorId) => b.sizes.forEach((size, s) => {
      if (variantsOf(p, true).some((v) => v.colorId === colorId && v.size === size)) return;
      db.variants.push({ id: newId(), productId: p.id, colorId, size, sizePosition: s, sku: `${p.slug.split('-').map((w) => w[0]).join('').toUpperCase()}-${colour(colorId).slug.slice(0, 3).toUpperCase()}-${String(size).replace(/\s/g, '').toUpperCase()}`, price: template?.price ?? 0, compareAt: template?.compareAt ?? null, cost: template?.cost ?? 0, stock: 0, active: true });
    }));
    return productEditorOut(p);
  });

  const variant = (c) => db.variants.find((v) => v.id === c.params.id) || fail(404, 'not_found', 'No such variant.');
  api.patch('/variants/:id', editor, (c) => {
    const v = variant(c);
    if (c.body.price !== undefined) v.price = moneyIn(c.body.price, 'price');
    if (c.body.compareAtPrice !== undefined) v.compareAt = c.body.compareAtPrice === null ? null : moneyIn(c.body.compareAtPrice, 'compareAtPrice');
    if (c.body.cost !== undefined) v.cost = moneyIn(c.body.cost, 'cost');
    if (c.body.sku !== undefined) { if (db.variants.some((x) => x.sku === c.body.sku && x !== v)) invalid({ sku: ['Another variant already uses that SKU.'] }); v.sku = c.body.sku; }
    if (v.compareAt !== null && v.compareAt <= v.price) invalid({ compareAtPrice: ['The compare-at price must be higher than the price.'] });
    const p = db.products.find((x) => x.id === v.productId);
    p.updatedAt = now();
    return productEditorOut(p);
  });
  api.post('/variants/:id/stock', editor, (c) => {
    const v = variant(c);
    const before = v.stock;
    const next = c.body.setTo !== undefined ? Number(c.body.setTo) : v.stock + Number(c.body.delta);
    if (!Number.isInteger(next) || next < 0) invalid({ [c.body.setTo !== undefined ? 'setTo' : 'delta']: ['Stock can’t go below zero.'] });
    v.stock = next;
    audit(c, 'stock', 'variant', v.id, { stock: before }, { stock: next, reason: c.body.reason || 'adjustment' });
    if (before === 0 && next > 0) db.restock.filter((r) => r.variantId === v.id).forEach((r) => email(r.email, 'Back in stock'));
    return productEditorOut(db.products.find((x) => x.id === v.productId));
  });

  /* ---- Customers ---------------------------------------------------------- */

  const people = staff('customers.view');
  api.get('/customers', people, (c) => {
    const q = (c.q('q') || '').toLowerCase();
    const base = customerRows().filter((u) => !q || `${u.name} ${u.email} ${u.city}`.toLowerCase().includes(q));
    const rows = sortBy(base.filter(TABS.customers[c.q('segment', 'all')] || TABS.customers.all), c.q('ordering'), { name: (u) => u.name, totalSpent: (u) => u.totalSpent, orderCount: (u) => u.orderCount, createdAt: (u) => u.createdAt }, '-totalSpent');
    const out = paged(c, rows, countTabs(base, TABS.customers));
    return { ...out, results: out.results.map(customerRowOut) };
  });
  const customerDetail = (c, u) => ({ ...customerRowOut(customerRows().find((r) => r.id === u.id)), firstName: u.firstName, lastName: u.lastName, emailVerified: u.emailVerified, addresses: u.addresses, note: u.note, orders: db.orders.filter((o) => o.userId === u.id).map((o) => orderAdminOut(o, c.permissions, { full: false })) });
  const findCustomer = (c) => db.users.find((u) => u.id === c.params.id && !u.isStaff) || fail(404, 'not_found', 'No such customer.');
  api.get('/customers/:id', people, (c) => customerDetail(c, findCustomer(c)));
  api.patch('/customers/:id', people, (c) => {
    const u = findCustomer(c);
    if (c.body.email || c.body.password) fail(403, 'permission_denied', 'Staff can’t change a customer’s email or password.');
    if (typeof c.body.note === 'string') u.note = c.body.note;
    if (Array.isArray(c.body.tags)) u.tags = c.body.tags.map(String);
    audit(c, 'update', 'customer', u.id);
    return customerDetail(c, u);
  });

  /* ---- Discounts ---------------------------------------------------------- */

  const promos = staff('discounts.manage');
  const KINDS = ['percentage', 'fixed', 'free_shipping'];
  function applyDiscount(d, b, isNew) {
    if (b.code !== undefined) { const code = String(b.code).trim().toUpperCase(); if (!/^[A-Z0-9]{3,20}$/.test(code)) invalid({ code: ['Use 3 to 20 letters and numbers.'] }); if (db.discounts.some((x) => x.code === code && x !== d)) invalid({ code: ['That code already exists.'] }); d.code = code; }
    const used = !isNew && d.timesUsed > 0;
    if ((b.kind !== undefined && b.kind !== d.kind) || (b.value !== undefined && b.value !== d.value)) {
      if (used) fail(409, 'not_allowed', 'This code has been used, so its type and value can’t change. Create a new code instead.');
      if (b.kind !== undefined) { if (!KINDS.includes(b.kind)) invalid({ kind: [`Use one of: ${KINDS.join(', ')}.`] }); d.kind = b.kind; }
      if (b.value !== undefined) d.value = Number(b.value);
    }
    if (d.kind === 'percentage' && !(d.value > 0 && d.value <= 100)) invalid({ value: ['Enter a percentage from 1 to 100.'] });
    if (d.kind === 'fixed' && !(Number.isInteger(d.value) && d.value > 0)) invalid({ value: ['Enter an amount in cents.'] });
    for (const k of ['summary', 'startsAt', 'endsAt', 'usageLimit', 'oncePerCustomer', 'categorySlug', 'isActive']) if (b[k] !== undefined) d[k] = b[k];
    if (b.minimumSubtotal !== undefined) d.minimumSubtotal = moneyIn(b.minimumSubtotal, 'minimumSubtotal');
    if (d.startsAt && d.endsAt && d.endsAt <= d.startsAt) invalid({ endsAt: ['The end must be after the start.'] });
    d.updatedAt = now();
  }
  api.get('/discounts', promos, (c) => {
    const q = (c.q('q') || '').toLowerCase();
    const base = db.discounts.filter((d) => !q || `${d.code} ${d.summary}`.toLowerCase().includes(q));
    const out = paged(c, base.filter(TABS.discounts[c.q('status', 'all')] || TABS.discounts.all), countTabs(base, TABS.discounts));
    return { ...out, results: out.results.map(discountOut) };
  });
  api.post('/discounts', promos, (c) => {
    need(c.body, 'code', 'kind');
    const d = { id: newId(), code: '', summary: '', kind: 'percentage', value: 0, minimumSubtotal: 0, startsAt: null, endsAt: null, usageLimit: null, timesUsed: 0, categorySlug: null, oncePerCustomer: false, isActive: true };
    applyDiscount(d, c.body, true);
    db.discounts.unshift(d);
    audit(c, 'create', 'discount', d.id, null, { code: d.code });
    c.status = 201;
    return discountOut(d);
  });
  const discount = (c) => db.discounts.find((d) => d.id === c.params.id) || fail(404, 'not_found', 'No such discount.');
  api.get('/discounts/:id', promos, (c) => discountOut(discount(c)));
  api.patch('/discounts/:id', promos, (c) => { const d = discount(c); checkFresh(d, c.body); applyDiscount(d, c.body, false); audit(c, 'update', 'discount', d.id); return discountOut(d); });
  api.delete('/discounts/:id', promos, (c) => { const d = discount(c); d.isActive = false; d.updatedAt = now(); audit(c, 'deactivate', 'discount', d.id); });

  /* ---- Content ------------------------------------------------------------ */

  const writer = staff('content.edit');
  const block = (c) => db.content[c.params.key] || fail(404, 'not_found', 'No such content. Use home, announcement or navigation.');
  const blockOut = (key, b) => ({ key, draft: b.draft, published: b.published, publishedAt: b.publishedAt, hasUnpublishedChanges: JSON.stringify(b.draft) !== JSON.stringify(b.published) });
  api.post('/content/media', writer, (c) => { const id = newId(); c.status = 201; return { mediaId: id, uploadUrl: `${c.baseUrl}/mock-storage/${id}`, method: 'PUT', url: `https://picsum.photos/seed/${id.slice(0, 8)}/1800/1000` }; });
  api.get('/content/:key', writer, (c) => blockOut(c.params.key, block(c)));
  api.put('/content/:key', writer, (c) => { const b = block(c); b.draft = c.body.draft ?? c.body; audit(c, 'save-draft', 'content', c.params.key); return blockOut(c.params.key, b); });
  api.post('/content/:key/publish', writer, (c) => { const b = block(c); b.published = structuredClone(b.draft); b.publishedAt = now(); audit(c, 'publish', 'content', c.params.key); return blockOut(c.params.key, b); });
  api.post('/content/:key/preview-link', writer, (c) => {
    block(c);
    const token = newToken().slice(0, 24);
    db.previews[token] = { key: c.params.key, expiresAt: Date.now() + 60 * 60 * 1000 };
    return { token, expiresIn: 3600, apiUrl: `${c.baseUrl}/api/v1/${c.params.key === 'navigation' ? 'navigation' : `content/${c.params.key}`}?preview=${token}` };
  });
  api.get('/pages', writer, () => ({ results: db.pages }));
  api.post('/pages', writer, (c) => {
    const b = need(c.body, 'title');
    const p = { id: newId(), slug: slugify(b.slug || b.title), title: b.title, body: b.body || '', seo: b.seo || { title: `${b.title} — Sorrel`, description: '' }, updatedAt: now() };
    if (db.pages.some((x) => x.slug === p.slug)) invalid({ slug: ['Another page already uses that address.'] });
    db.pages.push(p);
    c.status = 201;
    return p;
  });
  const pageById = (c) => db.pages.find((p) => p.id === c.params.id) || fail(404, 'not_found', 'No such page.');
  api.get('/pages/:id', writer, (c) => pageById(c));
  api.patch('/pages/:id', writer, (c) => { const p = pageById(c); checkFresh(p, c.body); for (const k of ['title', 'body', 'seo']) if (c.body[k] !== undefined) p[k] = c.body[k]; p.updatedAt = now(); audit(c, 'update', 'page', p.id); return p; });
  api.delete('/pages/:id', writer, (c) => { const p = pageById(c); db.pages.splice(db.pages.indexOf(p), 1); audit(c, 'delete', 'page', p.id); });

  /* ---- Settings and staff ------------------------------------------------- */

  const owner = staff('settings.manage');
  const settingsOut = (section) => section === 'shipping'
    ? { methods: db.shippingMethods.map((m) => ({ ...m, price: money(m.price), freeOver: m.freeOver === null ? null : money(m.freeOver) })), countries: db.settings.countries }
    : db.settings[section];
  api.get('/settings/:section', owner, (c) => {
    if (!['general', 'shipping', 'taxes', 'payments'].includes(c.params.section)) fail(404, 'not_found', 'No such settings section.');
    return settingsOut(c.params.section);
  });
  api.patch('/settings/:section', owner, (c) => {
    const s = c.params.section;
    if (!['general', 'shipping', 'taxes', 'payments'].includes(s)) fail(404, 'not_found', 'No such settings section.');
    if (s === 'shipping') {
      for (const m of c.body.methods || []) {
        const mine = db.shippingMethods.find((x) => x.id === m.id);
        if (!mine) continue;
        if (m.price !== undefined) mine.price = moneyIn(m.price, 'price');
        if (m.freeOver !== undefined) mine.freeOver = m.freeOver === null ? null : moneyIn(m.freeOver, 'freeOver');
        for (const k of ['name', 'description', 'active', 'minDays', 'maxDays']) if (m[k] !== undefined) mine[k] = m[k];
      }
      if (Array.isArray(c.body.countries)) db.settings.countries = c.body.countries;
    } else {
      checkFresh(db.settings[s], c.body);
      if (s === 'taxes' && c.body.rate !== undefined && !(c.body.rate >= 0 && c.body.rate < 1)) invalid({ rate: ['Send the rate as a fraction, for example 0.08.'] });
      Object.assign(db.settings[s], c.body, { updatedAt: now() });
    }
    audit(c, 'update', 'settings', s);
    return settingsOut(s);
  });

  const member = (c) => db.users.find((u) => u.id === c.params.id && u.isStaff) || fail(404, 'not_found', 'No such member of staff.');
  const lastOwner = (u) => u.role === 'owner' && db.users.filter((x) => x.isStaff && x.isActive && x.role === 'owner').length === 1;
  api.get('/staff', owner, () => ({ results: db.users.filter((u) => u.isStaff).map(staffOut), roles: Object.keys(ROLES) }));
  api.post('/staff', owner, (c) => {
    const b = need(c.body, 'email', 'role', 'firstName', 'lastName');
    if (!ROLES[b.role]) invalid({ role: [`Use one of: ${Object.keys(ROLES).join(', ')}.`] });
    if (findUserByEmail(b.email)) invalid({ email: ['Someone already has that email.'] });
    const u = { id: newId(), email: b.email.toLowerCase(), password: PASSWORDS.staff, emailVerified: false, firstName: b.firstName, lastName: b.lastName, isStaff: true, role: b.role, isActive: true, addresses: [], sizes: {}, preferences: {}, wishlist: [], note: '', tags: [], createdAt: now() };
    db.users.push(u);
    email(u.email, 'You’ve been invited to the Sorrel admin');
    audit(c, 'invite', 'staff', u.id, null, { role: u.role });
    c.status = 201;
    return staffOut(u);
  });
  api.patch('/staff/:id', owner, (c) => {
    const u = member(c);
    if (c.body.role !== undefined) {
      if (!ROLES[c.body.role]) invalid({ role: [`Use one of: ${Object.keys(ROLES).join(', ')}.`] });
      if (lastOwner(u) && c.body.role !== 'owner') fail(409, 'not_allowed', 'There must always be at least one owner.');
      u.role = c.body.role;
    }
    if (c.body.isActive === false && lastOwner(u)) fail(409, 'not_allowed', 'There must always be at least one owner.');
    if (c.body.isActive !== undefined) u.isActive = !!c.body.isActive;
    audit(c, 'update', 'staff', u.id);
    return staffOut(u);
  });
  api.delete('/staff/:id', owner, (c) => { const u = member(c); if (lastOwner(u)) fail(409, 'not_allowed', 'There must always be at least one owner.'); u.isActive = false; audit(c, 'deactivate', 'staff', u.id); });
  api.post('/staff/:id/reset-two-step', owner, (c) => { const u = member(c); email(u.email, 'Set up two-step sign-in again'); audit(c, 'reset-two-step', 'staff', u.id); });

  /* ---- Exports and audit -------------------------------------------------- */

  api.post('/exports', any, (c) => {
    const type = need(c.body, 'type').type;
    const needs = { orders: 'orders.view', products: 'products.view', customers: 'customers.view' }[type] || invalid({ type: ['Use orders, products or customers.'] });
    if (!c.permissions.includes(needs)) fail(403, 'permission_denied', `Your role can’t export ${type}.`);
    const job = { id: newId(), type, status: 'queued', requestedBy: staffOut(c.staff).name, at: now() };
    db.exports.unshift(job);
    email(c.staff.email, `Your ${type} export is ready`);
    c.status = 202;
    return job;
  });
  api.get('/audit-log', owner, (c) => paged(c, db.auditLog.filter((e) => (!c.q('actor') || e.actorId === c.q('actor')) && (!c.q('model') || e.model === c.q('model')) && (!c.q('from') || e.at >= c.q('from')) && (!c.q('to') || e.at <= c.q('to') + 'T23:59:59Z'))));
}

export { card, cents };
