// Rebuilds seed/catalog.json from the mockup's catalogue (mockup/assets/js/data.js).
// Run it only when the mockup's products change:  npm run build-seed
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const window = {};
vm.runInNewContext(readFileSync(here('../../mockup/assets/js/data.js'), 'utf8'), { window });
const S = window.SORREL;

const catalog = {
  config: S.config,
  colors: S.colors,
  categories: S.categories,
  products: S.products.map((p) => ({
    slug: p.id, name: p.name, category: p.category, department: p.gender,
    price: p.price, compareAt: p.compareAt, badge: p.badge,
    colors: p.colors, sizes: p.sizes, soldOut: p.soldOut,
    images: p.gallery, rating: p.rating, reviews: p.reviews,
  })),
};
writeFileSync(here('../seed/catalog.json'), JSON.stringify(catalog, null, 1) + '\n');
console.log(`seed/catalog.json: ${catalog.products.length} products, ${Object.keys(catalog.colors).length} colours`);
