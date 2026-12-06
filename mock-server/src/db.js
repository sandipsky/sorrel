// The whole "database": one object in memory, seeded from the mockup's catalogue and
// optionally mirrored to data/db.json so changes survive a restart.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CONFIG } from './http.js';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const FILE = here('../data/db.json');
export const CURRENCY = 'USD';
export const cents = (dollars) => Math.round(dollars * 100);
export const money = (amount) => ({ amount, currency: CURRENCY });
export const slugify = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** A stable UUID for a seed record, so ids are the same after every reset. */
export const seedId = (...parts) => {
  const h = createHash('md5').update(parts.join('/')).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const num = (s) => parseInt(createHash('md5').update(s).digest('hex').slice(0, 6), 16);

export const PASSWORDS = { customer: 'sorrel-demo', staff: 'sorrel-admin', code: '123456' };

export const ROLES = {
  owner: ['orders.view', 'orders.fulfil', 'orders.manage', 'orders.refund', 'products.view', 'products.edit', 'customers.view', 'discounts.manage', 'content.edit', 'settings.manage'],
  manager: ['orders.view', 'orders.fulfil', 'orders.manage', 'orders.refund', 'products.view', 'products.edit', 'customers.view', 'discounts.manage', 'content.edit'],
  fulfilment: ['orders.view', 'orders.fulfil', 'products.view'],
  catalogue: ['orders.view', 'products.view', 'products.edit'],
  content: ['products.view', 'content.edit'],
};

function seed() {
  const cat = JSON.parse(readFileSync(here('../seed/catalog.json'), 'utf8'));
  const at = (day, time = '12:00') => `2026-${day}T${time}:00Z`;

  const colours = Object.entries(cat.colors).map(([slug, c]) => ({ id: seedId('colour', slug), slug, name: c.name, hex: c.hex }));
  const categories = cat.categories.map((name, position) => ({ id: seedId('category', name), slug: slugify(name), name, labelMen: name === 'Shirts & Blouses' ? 'Shirts' : null, position }));

  const CARE = ['Machine wash cold with like colours', 'Do not tumble dry', 'Cool iron if needed'];
  const products = [];
  const variants = [];
  cat.products.forEach((p, i) => {
    const id = seedId('product', p.slug);
    const category = categories.find((c) => c.name === p.category);
    const low = p.badge === 'Low stock';
    products.push({
      id, slug: p.slug, name: p.name, department: p.department, categoryId: category.id,
      description: `${p.name}, cut from natural fibres and made to be worn for years. Part of our ${p.category.toLowerCase()} range.`,
      badge: p.badge === 'New' ? 'new' : p.badge === 'Bestseller' ? 'bestseller' : null,
      status: 'active', position: i,
      publishedAt: p.badge === 'New' ? at(`11-${String(28 - (i % 9)).padStart(2, '0')}`) : at(`0${1 + (i % 9)}-${String(10 + (i % 18)).padStart(2, '0')}`),
      colorIds: p.colors.map((s) => colours.find((c) => c.slug === s).id),
      sizes: p.sizes,
      images: p.images.map((url, n) => ({ id: seedId('image', p.slug, n), url, alt: `${p.name}, view ${n + 1}`, width: 1200, height: 1500, colorId: null })),
      details: {
        materials: ['Natural fibres from certified mills', 'Fully lined where it matters', 'Corozo or horn buttons'],
        fit: 'True to size. Take your usual size.', fitScale: 0, care: CARE, origin: 'Made in Portugal',
        styleNumber: `SR-${1000 + i}`, modelNote: p.sizes.length > 1 ? `Model is 5'9" and wears a ${p.sizes[1] || p.sizes[0]}` : null,
      },
      sizeGuideId: p.sizes[0] === 'One size' ? null : p.sizes[0] === '28' ? 'bottoms' : 'tops',
      rating: { average: p.rating, count: p.reviews },
      relatedIds: [],
      seo: { title: `${p.name} — Sorrel`, description: `${p.name}. Free shipping over $150 and free repairs for life.` },
      updatedAt: at('12-01'),
    });
    p.colors.forEach((colorSlug) => p.sizes.forEach((size, s) => {
      const stock = p.soldOut.includes(size) ? 0 : low ? (s === 1 ? 2 : s === 2 ? 1 : 0) : (num(p.slug + colorSlug + size) % 30) + 4;
      variants.push({
        id: seedId('variant', p.slug, colorSlug, size), productId: id, colorId: colours.find((c) => c.slug === colorSlug).id, size, sizePosition: s,
        sku: `${p.slug.split('-').map((w) => w[0]).join('').toUpperCase()}-${colorSlug.slice(0, 3).toUpperCase()}-${size.replace(/\s/g, '').toUpperCase()}`,
        price: cents(p.price), compareAt: p.compareAt ? cents(p.compareAt) : null, cost: cents(p.price * 0.4), stock, active: true,
      });
    }));
  });
  // Related products: others in the same category first, then the same department
  products.forEach((p) => {
    const same = products.filter((o) => o.id !== p.id && o.categoryId === p.categoryId);
    const dept = products.filter((o) => o.id !== p.id && o.categoryId !== p.categoryId && o.department === p.department);
    p.relatedIds = [...same, ...dept].slice(0, 4).map((o) => o.id);
  });

  const REVIEWS = [
    [5, 'Better than the photos', 'The fabric has real weight to it and the stitching is tidy everywhere I looked.', 'true'],
    [4, 'Lovely, runs a touch large', 'Beautiful piece. I would size down if you are between sizes.', 'large'],
    [5, 'My most worn thing this autumn', 'Has already softened up nicely. Getting a second colour.', 'true'],
    [3, 'Good, but not perfect', 'Nice quality, though the colour is a little darker than it looked on screen.', 'true'],
    [5, 'Worth the price', 'You can tell where the money went. Arrived quickly and well packed.', 'true'],
    [4, 'Great fit', 'Fits exactly like the size guide said it would. Sleeves are a good length.', 'small'],
  ];
  const NAMES = ['Maya L.', 'Hannah R.', 'James O.', 'Priya S.', 'Daniel K.', 'Sofia M.'];
  const reviews = products.flatMap((p) => REVIEWS.map(([rating, title, body, fit], n) => ({
    id: seedId('review', p.slug, n), productId: p.id, rating, title, body, author: NAMES[(n + p.position) % 6], verifiedBuyer: n !== 3,
    sizeBought: p.sizes[Math.min(n % 3 + 1, p.sizes.length - 1)], fit, helpfulCount: (num(p.slug + n) % 24), status: 'published',
    createdAt: at(`11-${String(26 - n * 3).padStart(2, '0')}`),
  })));

  const address = (first, last, city, region, postal) => ({ id: seedId('address', first, last), firstName: first, lastName: last, line1: '2218 NW Kearney Street', line2: 'Apt 4B', city, region, postalCode: postal, country: 'US', phone: '(503) 555-0142', isDefault: true });
  const CUSTOMERS = [
    ['Maya Lindqvist', 'Portland', 'OR', '97210', '2024-03-12'], ['Hannah Rowe', 'Seattle', 'WA', '98101', '2024-06-03'], ['James Okafor', 'Austin', 'TX', '73301', '2024-09-21'],
    ['Priya Shah', 'Chicago', 'IL', '60601', '2025-01-08'], ['Daniel Kim', 'Brooklyn', 'NY', '11201', '2025-02-14'], ['Sofia Marchetti', 'Denver', 'CO', '80201', '2026-11-02'],
    ['Tom Becker', 'Boise', 'ID', '83701', '2023-08-19'], ['Aiko Tanaka', 'San Jose', 'CA', '95101', '2026-10-11'], ['Lucas Moreau', 'Minneapolis', 'MN', '55401', '2026-12-05'], ['Grace Adeyemi', 'Atlanta', 'GA', '30301', '2025-05-27'],
  ];
  const users = CUSTOMERS.map(([name, city, region, postal, since]) => {
    const [firstName, lastName] = name.split(' ');
    return {
      id: seedId('user', name), email: `${firstName}.${lastName}@example.com`.toLowerCase(), password: PASSWORDS.customer, emailVerified: true,
      firstName, lastName, isStaff: false, role: null, isActive: true, addresses: [address(firstName, lastName, city, region, postal)],
      sizes: { tops: 'M', bottoms: '30' }, preferences: { newCollections: true, restockAlerts: false }, wishlist: [], note: '', tags: [],
      createdAt: `${since}T10:00:00Z`,
    };
  });
  users[0].wishlist = [products[2].id, products[5].id];
  [['Sam Keller', 'owner'], ['Morgan Reyes', 'manager'], ['Farah Aziz', 'fulfilment'], ['Colin Marsh', 'catalogue'], ['Ines Duarte', 'content']].forEach(([name, role]) => {
    const [firstName, lastName] = name.split(' ');
    users.push({ id: seedId('staff', name), email: `${firstName}.${lastName}@sorrel.example`.toLowerCase(), password: PASSWORDS.staff, emailVerified: true, firstName, lastName, isStaff: true, role, isActive: true, addresses: [], sizes: {}, preferences: {}, wishlist: [], note: '', tags: [], createdAt: at('01-05') });
  });

  const shippingMethods = [
    { id: 'standard', name: 'Standard', description: 'Tracked, 3–5 working days', price: cents(cat.config.shipping.standard), freeOver: cents(cat.config.freeShippingThreshold), minDays: 3, maxDays: 5, active: true },
    { id: 'express', name: 'Express', description: 'Tracked, 1–2 working days', price: cents(cat.config.shipping.express), freeOver: null, minDays: 1, maxDays: 2, active: true },
    { id: 'pickup', name: 'Collect in store', description: 'Ready in 2 hours at our Portland shop', price: 0, freeOver: null, minDays: 0, maxDays: 0, active: true },
  ];

  const discounts = [
    ['WELCOME10', '10% off first order', 'percentage', 10, 0, null, null, null, 412, null],
    ['FREESHIP', 'Free standard shipping', 'free_shipping', 0, 0, null, '2026-12-31T23:59:00Z', 500, 96, null],
    ['KNIT20', '20% off knitwear', 'percentage', 20, 0, '2026-12-12T00:00:00Z', null, null, 0, 'knitwear'],
    ['VIP25', '$25 off orders over $200', 'fixed', 2500, 20000, null, null, 100, 38, null],
    ['AUTUMN15', '15% off the Autumn Edit', 'percentage', 15, 0, '2026-09-01T00:00:00Z', '2026-11-30T23:59:00Z', null, 1204, null],
  ].map(([code, summary, kind, value, minimumSubtotal, startsAt, endsAt, usageLimit, timesUsed, categorySlug]) => ({ id: seedId('discount', code), code, summary, kind, value, minimumSubtotal, startsAt, endsAt, usageLimit, timesUsed, categorySlug, oncePerCustomer: code === 'WELCOME10', isActive: true, updatedAt: at('12-01') }));

  // The same fourteen orders the admin mockup shows
  const ORDERS = [
    [48231, '12-06', '13:42', 0, [['everyday-organic-tee', 1], ['tapered-utility-trouser', 1]], 'paid', 'unfulfilled', 'standard'],
    [48230, '12-06', '12:10', 5, [['waxed-field-jacket', 1]], 'paid', 'unfulfilled', 'express'],
    [48229, '12-06', '09:55', 3, [['belted-wool-trench', 1], ['merino-crew-sweater', 1]], 'paid', 'unfulfilled', 'standard'],
    [48228, '12-05', '21:03', 8, [['tapered-utility-trouser', 1]], 'pending', 'unfulfilled', 'standard'],
    [48227, '12-05', '18:31', 1, [['pleated-midi-skirt', 1], ['garment-dyed-tee', 2]], 'paid', 'shipped', 'standard'],
    [48226, '12-05', '16:47', 6, [['camden-wool-blazer', 1], ['washed-poplin-shirt', 2]], 'paid', 'shipped', 'express'],
    [48225, '12-05', '11:20', 9, [['canvas-daypack', 1]], 'paid', 'shipped', 'pickup'],
    [48224, '12-04', '19:12', 2, [['straight-leg-jean', 1], ['loopback-sweatshirt', 1]], 'paid', 'delivered', 'standard'],
    [48223, '12-04', '15:02', 7, [['round-wire-sunglasses', 1]], 'failed', 'cancelled', 'standard'],
    [48222, '12-04', '10:36', 4, [['harbour-bomber', 1]], 'paid', 'delivered', 'standard'],
    [48221, '12-03', '20:44', 0, [['shawl-collar-pullover', 1]], 'refunded', 'returned', 'standard'],
    [48220, '12-03', '14:18', 6, [['woven-handle-bag', 1], ['washed-twill-cap', 1]], 'paid', 'delivered', 'express'],
    [48219, '12-03', '09:27', 3, [['denim-shirt-dress', 1]], 'paid', 'delivered', 'standard'],
    [48218, '12-02', '17:51', 9, [['wrap-midi-skirt', 1], ['stripe-poplin-shirt', 1]], 'paid', 'delivered', 'standard'],
  ];
  const orders = ORDERS.map(([n, day, time, ci, items, paymentStatus, fulfilmentStatus, methodId]) => {
    const user = users[ci];
    const placedAt = at(day, time);
    const lines = items.map(([slug, quantity], k) => {
      const p = products.find((x) => x.slug === slug);
      const v = variants.find((x) => x.productId === p.id && x.stock > 0) || variants.find((x) => x.productId === p.id);
      return {
        id: seedId('line', n, k), variantId: v.id, productId: p.id, productSlug: p.slug, name: p.name, colorName: colours.find((c) => c.id === v.colorId).name,
        size: v.size, sku: v.sku, image: p.images[0], quantity, unitPrice: v.price, compareAt: v.compareAt, lineTotal: v.price * quantity,
      };
    });
    const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
    const method = shippingMethods.find((m) => m.id === methodId);
    const shipping = method.freeOver && subtotal >= method.freeOver ? 0 : method.price;
    const tax = Math.round(subtotal * cat.config.taxRate);
    const events = [{ kind: 'placed', title: 'Order placed', detail: 'Online store', actor: null, at: placedAt }];
    if (paymentStatus !== 'pending') events.unshift(paymentStatus === 'failed'
      ? { kind: 'payment_failed', title: 'Payment failed', detail: 'The card was declined; order cancelled', actor: null, at: placedAt }
      : { kind: 'pay', title: 'Payment captured', detail: 'Card ending 4242, verified by the bank', actor: null, at: placedAt });
    if (['shipped', 'delivered', 'returned'].includes(fulfilmentStatus)) events.unshift({ kind: 'ship', title: 'Marked as shipped', detail: 'UPS · tracking 1Z84A2F003', actor: 'Farah Aziz', at: placedAt });
    if (['delivered', 'returned'].includes(fulfilmentStatus)) events.unshift({ kind: 'deliver', title: 'Delivered', detail: 'Confirmed by the carrier', actor: null, at: placedAt });
    if (fulfilmentStatus === 'returned') events.unshift({ kind: 'refund', title: 'Returned and refunded', detail: 'To the original payment method', actor: 'Morgan Reyes', at: placedAt });
    return {
      id: seedId('order', n), number: `SR-${n}`, userId: user.id, email: user.email, paymentStatus, fulfilmentStatus, lines,
      shippingAddress: user.addresses[0], billingAddress: user.addresses[0],
      shippingMethod: { id: method.id, name: method.name, description: method.description, price: shipping },
      discountCode: null,
      totals: { subtotal, discount: 0, shipping, tax, fees: [], total: subtotal + shipping + tax, itemCount: lines.reduce((s, l) => s + l.quantity, 0) },
      payment: { id: seedId('payment', n), method: 'card', provider: 'mock', status: paymentStatus, brand: 'visa', last4: '4242', gatewayReference: `mock_${n}` },
      tracking: ['shipped', 'delivered', 'returned'].includes(fulfilmentStatus) ? { carrier: 'UPS', number: '1Z84A2F003', url: 'https://example.com/track/1Z84A2F003' } : null,
      guestToken: seedId('token', n).replace(/-/g, ''), events, notes: [], placedAt, updatedAt: placedAt,
    };
  });

  const content = {
    home: {
      sections: [
        { type: 'hero', enabled: true, eyebrow: 'New in store', title: 'The Autumn Collection', text: 'Wool, waxed cotton and heavyweight knits in the colours of late October.', cta: { label: 'Shop the collection', href: '/shop?collection=new' }, image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1800&q=72' },
        { type: 'press', enabled: true, logos: ['Vogue', 'Monocle', 'Kinfolk', 'GQ', 'Cereal', 'Wallpaper*'] },
        { type: 'products', enabled: true, title: 'Trending now', collection: 'new', limit: 4 },
        { type: 'products', enabled: true, title: 'Best selling', collection: 'best', limit: 4 },
        { type: 'banner', enabled: true, title: 'Knitwear that gets better with age', cta: { label: 'Shop knitwear', href: '/shop?category=knitwear' }, image: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=1800&q=72' },
        { type: 'reviews', enabled: true, featured: { quote: 'The jacket I reach for every single morning.', author: 'Maya L.', product: 'waxed-field-jacket' } },
        { type: 'tiles', enabled: true, tiles: [{ title: 'Women', href: '/shop?department=women' }, { title: 'Men', href: '/shop?department=men' }] },
        { type: 'why', enabled: true, items: ['Fast delivery', 'Free shipping over $150', 'Easy 30-day returns'] },
        { type: 'journal', enabled: false, title: 'Journal' },
      ],
    },
    announcement: { enabled: true, messages: ['Free standard shipping on orders over $150', 'Free repairs for life on everything we make'] },
    navigation: {
      header: [{ label: 'Shop', href: '/shop' }, { label: 'Women', href: '/shop?department=women' }, { label: 'Men', href: '/shop?department=men' }, { label: 'Accessories', href: '/shop?category=accessories' }, { label: 'Our story', href: '/about' }],
      footer: [
        { title: 'Shop', links: [{ label: 'Women', href: '/shop?department=women' }, { label: 'Men', href: '/shop?department=men' }, { label: 'Sale', href: '/shop?sale=true' }] },
        { title: 'Help', links: [{ label: 'Shipping', href: '/pages/shipping' }, { label: 'Returns', href: '/pages/returns' }, { label: 'Contact', href: '/help' }] },
        { title: 'Company', links: [{ label: 'Our story', href: '/about' }, { label: 'Privacy', href: '/pages/privacy' }, { label: 'Terms', href: '/pages/terms' }] },
      ],
    },
  };
  const pages = [['story', 'Our story'], ['help', 'Help & contact'], ['shipping', 'Shipping'], ['returns', 'Returns'], ['privacy', 'Privacy policy'], ['terms', 'Terms of sale']]
    .map(([slug, title]) => ({ id: seedId('page', slug), slug, title, body: `<p>Placeholder copy for the ${title.toLowerCase()} page.</p>`, seo: { title: `${title} — Sorrel`, description: title }, updatedAt: at('11-20') }));

  const sizeGuides = {
    tops: { id: 'tops', name: 'Tops & outerwear', unit: 'in', columns: ['Size', 'Chest', 'Waist', 'Sleeve'], rows: [['XS', '32–34', '26–28', '31'], ['S', '35–37', '29–31', '32'], ['M', '38–40', '32–34', '33'], ['L', '41–43', '35–37', '34'], ['XL', '44–46', '38–40', '35']] },
    bottoms: { id: 'bottoms', name: 'Trousers & jeans', unit: 'in', columns: ['Waist', 'Hip', 'Inseam'], rows: [['28', '35', '32'], ['30', '37', '32'], ['32', '39', '32'], ['34', '41', '32'], ['36', '43', '32']] },
  };

  return {
    meta: { seededAt: new Date().toISOString(), orderSeq: 48232 },
    colours, categories, products, variants, reviews, users, shippingMethods, discounts, orders, pages, sizeGuides,
    content: Object.fromEntries(Object.entries(content).map(([key, value]) => [key, { draft: structuredClone(value), published: value, publishedAt: at('12-01') }])),
    settings: {
      general: { shopName: 'Sorrel', contactEmail: 'hello@sorrel.example', currency: CURRENCY, lowStockAt: 3, updatedAt: at('12-01') },
      taxes: { rate: cat.config.taxRate, pricesIncludeTax: false, updatedAt: at('12-01') },
      payments: { card: true, paypal: true, wallet: false, cod: true, updatedAt: at('12-01') },
      countries: ['US', 'CA'],
    },
    carts: {}, sessions: {}, idempotency: {}, tokens: {}, previews: {}, outbox: [], newsletter: [], contacts: [], restock: [], auditLog: [], exports: [], webhookEvents: [], helpful: {},
  };
}

/** The live data. Always import this object; reset() refills it in place. */
export const db = {};

export function reset() {
  for (const k of Object.keys(db)) delete db[k];
  Object.assign(db, seed());
  save(true);
  return db;
}

export function load() {
  if (CONFIG.persist && existsSync(FILE)) {
    try { Object.assign(db, JSON.parse(readFileSync(FILE, 'utf8'))); return 'data/db.json'; }
    catch (e) { console.warn('data/db.json could not be read; starting from the seed.'); }
  }
  Object.assign(db, seed());
  return 'seed';
}

let timer;
export function save(now = false) {
  if (!CONFIG.persist) return;
  clearTimeout(timer);
  const write = () => { mkdirSync(here('../data'), { recursive: true }); writeFileSync(FILE, JSON.stringify(db)); };
  if (now) write(); else timer = setTimeout(write, 250);
}

/** "Sends" an email: it is kept in the outbox, readable at GET /__mock/outbox. */
export function email(to, subject, data = {}) {
  db.outbox.unshift({ to, subject, ...data, at: new Date().toISOString() });
  db.outbox.length = Math.min(db.outbox.length, 100);
  console.log(`  ✉  ${subject} → ${to}${data.token ? `  token: ${data.token}` : ''}`);
}

export const now = () => new Date().toISOString();
