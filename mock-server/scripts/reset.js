// Puts data/db.json back to the seed. If the server is running, restart it afterwards
// (or call POST /__mock/reset instead, which resets a running server in place).
import { db, reset } from '../src/db.js';

reset();
console.log(`Reset: ${db.products.length} products, ${db.variants.length} variants, ${db.orders.length} orders, ${db.users.length} users.`);
