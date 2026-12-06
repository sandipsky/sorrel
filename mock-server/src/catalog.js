// Catalogue reads: product cards, product detail, and the listing with filters, facets and sorts.
import { db, money } from './db.js';
import { fail } from './http.js';

export const variantsOf = (p, all = false) => db.variants.filter((v) => v.productId === p.id && (all || v.active));
export const colour = (id) => db.colours.find((c) => c.id === id);
export const category = (id) => db.categories.find((c) => c.id === id);
export const bySlug = (slug) => db.products.find((p) => p.slug === slug);
export const findProduct = (slug, { staff = false } = {}) => {
  const p = bySlug(slug) || db.products.find((x) => x.id === slug);
  if (!p || (!staff && p.status !== 'active')) fail(404, 'not_found', 'No such product.');
  return p;
};
const colourOut = (c) => ({ id: c.id, slug: c.slug, name: c.name, hex: c.hex });
const imageOut = (i) => i && ({ url: i.url, alt: i.alt, width: i.width, height: i.height, ...(i.colorId ? { colorId: i.colorId } : {}) });

/** Price, stock and the derived badge for a product, from its variants. */
export function summary(p) {
  const vs = variantsOf(p);
  const stock = vs.reduce((s, v) => s + v.stock, 0);
  const cheapest = vs.reduce((a, v) => (!a || v.price < a.price ? v : a), null) || { price: 0, compareAt: null };
  const onSale = vs.some((v) => v.compareAt && v.compareAt > v.price);
  const badge = stock === 0 ? 'sold_out' : stock <= db.settings.general.lowStockAt ? 'low_stock' : onSale ? 'sale' : p.badge;
  return { vs, stock, price: cheapest.price, compareAt: onSale ? cheapest.compareAt : null, onSale, badge };
}

export function card(p) {
  const s = summary(p);
  const c = category(p.categoryId);
  return {
    id: p.id, slug: p.slug, name: p.name, department: p.department,
    category: { id: c.id, slug: c.slug, name: c.name },
    price: money(s.price), compareAtPrice: s.compareAt ? money(s.compareAt) : null, badge: s.badge || null,
    colors: p.colorIds.map((id) => colourOut(colour(id))),
    image: imageOut(p.images[0]) || null, hoverImage: imageOut(p.images[1]) || null,
    rating: p.rating,
  };
}

export function detail(p) {
  const s = summary(p);
  return {
    ...card(p),
    description: p.description,
    options: { colors: p.colorIds.map((id) => colourOut(colour(id))), sizes: p.sizes },
    variants: s.vs.map((v) => ({ id: v.id, sku: v.sku, colorId: v.colorId, size: v.size, price: money(v.price), compareAtPrice: v.compareAt ? money(v.compareAt) : null, stock: v.stock })),
    images: p.images.map(imageOut),
    details: p.details, sizeGuideId: p.sizeGuideId,
    relatedSlugs: p.relatedIds.map((id) => db.products.find((x) => x.id === id)?.slug).filter(Boolean),
    seo: p.seo, publishedAt: p.publishedAt,
  };
}

/** Cursor paging: the cursor is just an encoded offset. */
export function page(rows, cursor, limit) {
  const start = cursor ? Number(Buffer.from(cursor, 'base64url').toString()) || 0 : 0;
  const end = start + limit;
  return { results: rows.slice(start, end), nextCursor: end < rows.length ? Buffer.from(String(end)).toString('base64url') : null, total: rows.length };
}

const PRICE_BANDS = [[0, 5000, 'Under $50'], [5000, 10000, '$50 – $100'], [10000, 20000, '$100 – $200'], [20000, Infinity, 'Over $200']];

export function listing(c) {
  const f = {
    department: c.q('department'), category: c.qa('category'), size: c.qa('size'), color: c.qa('color'),
    priceMin: c.q('priceMin') ? Number(c.q('priceMin')) : null, priceMax: c.q('priceMax') ? Number(c.q('priceMax')) : null,
    sale: c.q('sale') === 'true', inStock: c.q('inStock') === 'true', q: (c.q('q') || '').trim().toLowerCase(), collection: c.q('collection'),
  };
  const rows = db.products.filter((p) => p.status === 'active').map((p) => ({ p, s: summary(p), cat: category(p.categoryId) }));
  const tests = {
    department: (r) => !f.department || r.p.department === f.department || r.p.department === 'unisex',
    category: (r) => !f.category.length || f.category.includes(r.cat.slug),
    size: (r) => !f.size.length || r.s.vs.some((v) => f.size.includes(v.size) && (!f.inStock || v.stock > 0)),
    color: (r) => !f.color.length || r.p.colorIds.some((id) => f.color.includes(colour(id).slug)),
    price: (r) => (f.priceMin === null || r.s.price >= f.priceMin) && (f.priceMax === null || r.s.price <= f.priceMax),
    sale: (r) => !f.sale || r.s.onSale,
    inStock: (r) => !f.inStock || r.s.stock > 0,
    q: (r) => !f.q || f.q.split(/\s+/).every((w) => `${r.p.name} ${r.cat.name} ${r.p.description} ${r.p.colorIds.map((id) => colour(id).name).join(' ')}`.toLowerCase().includes(w)),
    collection: (r) => !f.collection || (f.collection === 'new' ? r.p.badge === 'new' : f.collection === 'best' ? true : true),
  };
  const pass = (r, except) => Object.entries(tests).every(([k, t]) => k === except || t(r));
  let matched = rows.filter((r) => pass(r));

  // Each facet counts products that match every *other* filter, so options don't vanish when picked
  const count = (key, pick) => {
    const m = new Map();
    rows.filter((r) => pass(r, key)).forEach((r) => new Set(pick(r)).forEach((v) => m.set(v, (m.get(v) || 0) + 1)));
    return m;
  };
  const sizeOrder = ['XS', 'S', 'M', 'L', 'XL', '28', '30', '32', '34', '36', 'One size'];
  const facets = [
    { key: 'department', options: ['women', 'men'].map((d) => ({ value: d, label: d[0].toUpperCase() + d.slice(1), count: rows.filter((r) => pass(r, 'department') && (r.p.department === d || r.p.department === 'unisex')).length })) },
    { key: 'category', options: [...count('category', (r) => [r.cat.slug])].map(([value, n]) => ({ value, label: db.categories.find((x) => x.slug === value).name, count: n })).sort((a, b) => db.categories.findIndex((x) => x.slug === a.value) - db.categories.findIndex((x) => x.slug === b.value)) },
    { key: 'size', options: [...count('size', (r) => r.s.vs.map((v) => v.size))].map(([value, n]) => ({ value, label: value, count: n })).sort((a, b) => sizeOrder.indexOf(a.value) - sizeOrder.indexOf(b.value)) },
    { key: 'color', options: [...count('color', (r) => r.p.colorIds.map((id) => colour(id).slug))].map(([value, n]) => ({ value, label: db.colours.find((x) => x.slug === value).name, hex: db.colours.find((x) => x.slug === value).hex, count: n })) },
    { key: 'price', options: PRICE_BANDS.map(([min, max, label]) => ({ value: `${min}-${max === Infinity ? '' : max}`, label, count: rows.filter((r) => pass(r, 'price') && r.s.price >= min && r.s.price < max).length })) },
  ];

  const sort = c.q('sort', f.collection === 'best' ? 'best' : f.collection === 'new' ? 'newest' : 'featured');
  const sorts = {
    featured: (a, b) => a.p.position - b.p.position,
    newest: (a, b) => b.p.publishedAt.localeCompare(a.p.publishedAt),
    price_asc: (a, b) => a.s.price - b.s.price,
    price_desc: (a, b) => b.s.price - a.s.price,
    rating: (a, b) => b.p.rating.average - a.p.rating.average || b.p.rating.count - a.p.rating.count,
    best: (a, b) => b.p.rating.count - a.p.rating.count,
  };
  if (!sorts[sort]) fail(400, 'validation_error', 'Unknown sort.', { fields: { sort: [`Use one of: ${Object.keys(sorts).filter((k) => k !== 'best').join(', ')}.`] } });
  matched = matched.sort(sorts[sort]);
  const limit = Math.min(Math.max(Number(c.q('limit', 24)) || 24, 1), 48);
  const pg = page(matched, c.q('cursor'), limit);
  return { results: pg.results.map((r) => card(r.p)), total: pg.total, facets, nextCursor: pg.nextCursor };
}

export function reviewsFor(p, c) {
  let rows = db.reviews.filter((r) => r.productId === p.id && r.status === 'published');
  const breakdown = [5, 4, 3, 2, 1].map((rating) => ({ rating, count: rows.filter((r) => r.rating === rating).length }));
  if (c.q('rating')) rows = rows.filter((r) => r.rating === Number(c.q('rating')));
  const sorts = { newest: (a, b) => b.createdAt.localeCompare(a.createdAt), helpful: (a, b) => b.helpfulCount - a.helpfulCount, highest: (a, b) => b.rating - a.rating, lowest: (a, b) => a.rating - b.rating };
  rows.sort(sorts[c.q('sort', 'newest')] || sorts.newest);
  const pg = page(rows, c.q('cursor'), Math.min(Number(c.q('limit', 6)) || 6, 24));
  return { ...pg, results: pg.results.map(({ status, productId, ...r }) => r), rating: p.rating, breakdown };
}
