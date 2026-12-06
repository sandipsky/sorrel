/* SORREL — Mock catalogue
   Stand-in for the product API. The shape of these objects is the contract
   documented in docs/REQUIREMENTS.md (§ Data model) — keep them in sync.

   Photography: Unsplash (free licence), hot-linked through their image CDN.
   These are PLACEHOLDERS — replace with your own product photography. */
(function () {
  const S = (window.SORREL = window.SORREL || {});

  /* Image helpers — mimic a real image CDN (width/height/crop on the URL) */
  const img = (id, w = 800, h = 1000, extra = '') =>
    `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&h=${h}&q=72${extra}`;
  const crop = (id, x, y, z, w = 800, h = 1000) =>
    img(id, w, h, `&crop=focalpoint&fp-x=${x}&fp-y=${y}&fp-z=${z}`);
  S.img = img;
  S.crop = crop;

  S.config = {
    currency: '$',
    freeShippingThreshold: 150,
    shipping: { standard: 6, express: 14, pickup: 0 },
    taxRate: 0.08,
    promo: { WELCOME10: 0.1 },
  };

  S.colors = {
    olive: { name: 'Olive', hex: '#5f5b3c' },
    camel: { name: 'Camel', hex: '#b98a5e' },
    ink: { name: 'Ink', hex: '#1b1a16' },
    rust: { name: 'Rust', hex: '#b5552f' },
    cream: { name: 'Cream', hex: '#ece3d2' },
    charcoal: { name: 'Charcoal', hex: '#3b3b39' },
    white: { name: 'White', hex: '#ffffff' },
    sage: { name: 'Sage', hex: '#8a9a85' },
    navy: { name: 'Navy', hex: '#1f2a44' },
    indigo: { name: 'Indigo', hex: '#27344f' },
    chambray: { name: 'Chambray', hex: '#6f8cab' },
    sky: { name: 'Sky', hex: '#b9cfe0' },
    blush: { name: 'Blush', hex: '#e2b1a4' },
    khaki: { name: 'Khaki', hex: '#a39472' },
    marigold: { name: 'Marigold', hex: '#e2812b' },
    grey: { name: 'Grey marl', hex: '#a9a8a4' },
    gold: { name: 'Gold / Green', hex: '#c9a66b' },
  };

  const ALPHA = ['XS', 'S', 'M', 'L', 'XL'];
  const WAIST = ['28', '30', '32', '34', '36'];
  const ONE = ['One size'];

  /* id, name, category, gender, price, compareAt, badge, colors, sizes, soldOut sizes, photo, focal point [x,y,zoom] for the hover/detail crop */
  const rows = [
    ['waxed-field-jacket', 'Waxed Field Jacket', 'Outerwear', 'women', 189, null, 'New', ['olive', 'camel', 'ink'], ALPHA, ['XS'], '1544022613-e87ca75a784a', [0.5, 0.3, 1.9], 4.7, 128],
    ['belted-wool-trench', 'Belted Wool Trench', 'Outerwear', 'women', 209, 248, 'Sale', ['camel', 'ink'], ALPHA, [], '1539533018447-63fcce2678e3', [0.5, 0.42, 2.1], 4.8, 86],
    ['camden-wool-blazer', 'Camden Wool Blazer', 'Outerwear', 'men', 220, null, 'Bestseller', ['camel', 'charcoal'], ALPHA, ['XL'], '1552374196-1ab2a1c593e8', [0.5, 0.3, 2.1], 4.9, 214],
    ['harbour-bomber', 'Harbour Bomber', 'Outerwear', 'men', 165, 195, 'Sale', ['rust', 'navy', 'olive'], ALPHA, [], '1591047139829-d91aecb6caea', [0.45, 0.45, 1.8], 4.5, 61],
    ['open-knit-poncho', 'Open-Knit Poncho', 'Knitwear', 'women', 98, null, null, ['cream'], ONE, [], '1434389677669-e08b4cac3105', [0.5, 0.45, 1.9], 4.4, 37],
    ['merino-crew-sweater', 'Merino Crew Sweater', 'Knitwear', 'women', 118, null, 'New', ['marigold', 'cream', 'charcoal'], ALPHA, [], '1578587018452-892bacefd3f2', [0.5, 0.45, 1.8], 4.6, 92],
    ['shawl-collar-pullover', 'Shawl Collar Pullover', 'Knitwear', 'men', 108, 135, 'Sale', ['charcoal', 'navy'], ALPHA, ['S'], '1506794778202-cad84cf45f1d', [0.5, 0.78, 1.9], 4.7, 58],
    ['everyday-organic-tee', 'Everyday Organic Tee', 'Tops', 'men', 38, null, 'Bestseller', ['white', 'ink', 'sage'], ALPHA, [], '1521572163474-6864f9cf17ab', [0.5, 0.35, 1.8], 4.8, 412],
    ['garment-dyed-tee', 'Garment-Dyed Tee', 'Tops', 'women', 34, 42, 'Sale', ['sage', 'cream', 'rust'], ALPHA, [], '1523381210434-271e8be1f52b', [0.6, 0.5, 1.6], 4.5, 77],
    ['chambray-work-shirt', 'Chambray Work Shirt', 'Shirts & Blouses', 'men', 88, null, null, ['chambray'], ALPHA, ['XS'], '1596755094514-f87e34085b2c', [0.5, 0.42, 1.9], 4.6, 49],
    ['washed-poplin-shirt', 'Washed Poplin Shirt', 'Shirts & Blouses', 'men', 84, null, 'New', ['sky', 'white'], ALPHA, [], '1558171813-4c088753af8f', [0.55, 0.3, 1.9], 4.4, 23],
    ['stripe-poplin-shirt', 'Stripe Poplin Shirt', 'Shirts & Blouses', 'women', 79, null, null, ['ink', 'chambray'], ALPHA, ['XL'], '1583496661160-fb5886a0aaaa', [0.5, 0.3, 2], 4.3, 31],
    ['tapered-utility-trouser', 'Tapered Utility Trouser', 'Trousers & Jeans', 'men', 96, null, null, ['khaki', 'navy', 'ink'], WAIST, [], '1473966968600-fa801b869a1a', [0.5, 0.55, 1.7], 4.6, 104],
    ['straight-leg-jean', 'Straight-Leg Jean', 'Trousers & Jeans', 'men', 89, 110, 'Sale', ['indigo', 'ink'], WAIST, ['28'], '1624378439575-d8705ad7ae80', [0.5, 0.25, 2], 4.7, 139],
    ['soft-cargo-trouser', 'Soft Cargo Trouser', 'Trousers & Jeans', 'women', 85, 110, 'Sale', ['blush', 'cream'], ALPHA, [], '1594633312681-425c7b97ccd1', [0.5, 0.3, 2], 4.2, 45],
    ['denim-shirt-dress', 'Denim Shirt Dress', 'Dresses', 'women', 124, null, null, ['chambray'], ALPHA, ['L'], '1591369822096-ffd140ec948f', [0.5, 0.3, 2], 4.6, 68],
    ['pleated-midi-skirt', 'Pleated Midi Skirt', 'Skirts & Shorts', 'women', 92, null, 'New', ['blush', 'ink'], ALPHA, [], '1577900232427-18219b9166a0', [0.75, 0.4, 1.6], 4.6, 37],
    ['wrap-midi-skirt', 'Wrap Midi Skirt', 'Skirts & Shorts', 'women', 86, null, null, ['cream', 'sage'], ALPHA, ['XL'], '1592301933927-35b597393c0a', [0.5, 0.65, 1.8], 4.5, 52],
    ['box-pleat-mini-skirt', 'Box-Pleat Mini Skirt', 'Skirts & Shorts', 'women', 58, 72, 'Sale', ['ink'], ALPHA, [], '1583496661160-fb5886a0aaaa', [0.5, 0.65, 1.8], 4.4, 29],
    ['loopback-sweatshirt', 'Loopback Sweatshirt', 'Knitwear', 'men', 62, 78, 'Sale', ['white', 'charcoal', 'sage'], ALPHA, [], '1620799140408-edc6dcb6d633', [0.5, 0.4, 1.7], 4.5, 156],
    ['canvas-daypack', 'Canvas Daypack', 'Accessories', 'unisex', 96, 120, 'Sale', ['navy', 'olive'], ONE, [], '1553062407-98eeb64c6a62', [0.4, 0.55, 1.8], 4.8, 73],
    ['woven-handle-bag', 'Woven Top-Handle Bag', 'Accessories', 'women', 145, null, 'Low stock', ['rust'], ONE, [], '1590874103328-eac38a683ce7', [0.5, 0.55, 1.7], 4.9, 28],
    ['washed-twill-cap', 'Washed Twill Cap', 'Accessories', 'unisex', 32, null, null, ['charcoal', 'cream'], ONE, [], '1521369909029-2afed882baee', [0.45, 0.5, 1.6], 4.4, 95],
    ['round-wire-sunglasses', 'Round Wire Sunglasses', 'Accessories', 'unisex', 110, null, null, ['gold'], ONE, [], '1511499767150-a48a237f0083', [0.45, 0.5, 1.8], 4.6, 52],
    ['rib-tank-set', 'Rib Tank — Set of 3', 'Tops', 'women', 48, null, 'Sold out', ['grey'], ALPHA, ALPHA, '1525171254930-643fc658b64e', [0.5, 0.4, 1.7], 4.5, 119],
  ];

  S.products = rows.map(([id, name, category, gender, price, compareAt, badge, colors, sizes, soldOut, photo, fp, rating, reviews]) => ({
    id, name, category, gender, price, compareAt, badge, colors, sizes, soldOut, photo, fp, rating, reviews,
    image: img(photo),
    imageHover: crop(photo, fp[0], fp[1], fp[2]),
    thumb: img(photo, 240, 300),
    gallery: [
      img(photo, 1200, 1500),
      crop(photo, fp[0], fp[1], fp[2], 1200, 1500),
      crop(photo, Math.min(fp[0] + 0.12, 0.9), Math.min(fp[1] + 0.25, 0.9), fp[2] + 0.8, 1200, 1500),
      crop(photo, Math.max(fp[0] - 0.1, 0.1), Math.max(fp[1] - 0.05, 0.1), 1.35, 1200, 1500),
    ],
    isSoldOut: soldOut.length === sizes.length,
    url: `product.html?id=${id}`,
  }));

  S.byId = (id) => S.products.find((p) => p.id === id);

  S.categories = ['Outerwear', 'Knitwear', 'Tops', 'Shirts & Blouses', 'Dresses', 'Trousers & Jeans', 'Skirts & Shorts', 'Accessories'];
  // Menswear has no blouses, skirts or dresses: shorter labels and a shorter list.
  S.categoriesFor = (gender) => (gender === 'men' ? S.categories.filter((c) => !['Dresses', 'Skirts & Shorts'].includes(c)) : S.categories);
  S.catLabel = (category, gender) => (gender === 'men' && category === 'Shirts & Blouses' ? 'Shirts' : category);
  S.catUrl = (category, gender) => `shop.html?${gender && gender !== 'unisex' && category !== 'Accessories' ? `gender=${gender}&` : ''}category=${encodeURIComponent(category)}`;

  /* Editorial imagery used across pages */
  S.editorial = {
    trench: '1539533018447-63fcce2678e3',
    blazer: '1552374196-1ab2a1c593e8',
    window: '1488161628813-04466f872be2',
    knitRail: '1558769132-cb1aea458c5e',
    shirtRail: '1603252109303-2751441dd157',
    whiteRail: '1490481651871-ab68de25d43d',
    jacketRail: '1551488831-00ddcb6c6bd3',
    flatlay: '1479064555552-3ef4979f8908',
    knitFlatlay: '1556905055-8f358a7a47b2',
    store: '1441984904996-e0b6ba687e04',
    storeWindow: '1445205170230-053b83016050',
    arcade: '1485462537746-965f33f7f6a7',
    glove: '1483118714900-540cf339fd46',
    lake: '1475180098004-ca77a66827be',
  };
})();
