// Sorrel mock server — a stand-in for the Django API while the front ends are built.
//   npm start        run it          npm run dev     run it and restart on changes
//   npm run reset    put the data back to the seed
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { CONFIG, createApp } from './src/http.js';
import { db, load, save } from './src/db.js';
import { attachSession } from './src/auth.js';
import { storefront } from './src/routes-storefront.js';
import { admin } from './src/routes-admin.js';
import { mock } from './src/routes-mock.js';

/** Builds the app and returns a Node server. Used by `npm start` and by the tests. */
export function build() {
  const source = load();
  const app = createApp({ before: [attachSession], onWrite: () => save() });
  admin(app);       // registered first so /api/v1/admin/… is never mistaken for a storefront path
  storefront(app);
  mock(app);
  return { server: createServer((req, res) => app.handle(req, res)), app, source };
}

// pathToFileURL, not `file://${argv[1]}`: on Windows argv[1] is C:\… and the two never match
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { server, app, source } = build();
  server.listen(CONFIG.port, () => {
    const base = `http://localhost:${CONFIG.port}`;
    console.log(`
  Sorrel mock server   ${base}

  Storefront API   ${base}/api/v1
  Staff API        ${base}/api/v1/admin
  Test accounts    ${base}/__mock/accounts
  Sent emails      ${base}/__mock/outbox
  All routes       ${base}/__mock/routes   (${app.routes.length})

  Data: ${db.products.length} products, ${db.orders.length} orders, loaded from ${source}
  Delay ${CONFIG.delay} ms · CSRF ${CONFIG.csrf ? 'enforced' : 'off'} · changes ${CONFIG.persist ? 'saved to data/db.json' : 'kept in memory only'}
`);
  });
  // Ctrl+C or a restart: write any change still waiting to be saved, then stop
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { save(true); process.exit(0); });
}
