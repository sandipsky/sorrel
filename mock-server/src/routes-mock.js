// Everything that is NOT part of the real API: the pretend payment gateway, pretend file
// storage, webhooks you can fire by hand, and developer helpers under /__mock.
import { db, reset, save, PASSWORDS } from './db.js';
import { CONFIG, fail, need } from './http.js';
import { applyWebhook, gatewayPay } from './orders.js';

const pageShell = (title, body) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title>
<body style="font:16px/1.5 system-ui,sans-serif;max-width:420px;margin:12vh auto;padding:0 24px;color:#1b1a16">${body}</body></html>`;
const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

export function mock(app) {
  app.on('GET', '/healthz', () => ({ status: 'ok', products: db.products.length, orders: db.orders.length }));

  app.on('GET', '/', (c) => ({
    name: 'Sorrel mock server',
    docs: 'See mock-server/README.md and docs/API_ENDPOINTS.md',
    storefrontApi: `${c.baseUrl}/api/v1`, staffApi: `${c.baseUrl}/api/v1/admin`,
    helpers: [`${c.baseUrl}/__mock/routes`, `${c.baseUrl}/__mock/accounts`, `${c.baseUrl}/__mock/outbox`],
  }));

  /* ---- Pretend payment gateway -------------------------------------------- */

  // Card payments: the storefront posts the client secret here, as a gateway's script would.
  // Send { cardNumber } (ending 0002 declines) or { outcome: "success" | "fail" }.
  app.on('POST', '/mock-gateway/confirm', (c) => {
    const o = gatewayPay(need(c.body, 'clientSecret').clientSecret, c.body, () => save());
    c.status = 202;
    return { status: 'processing', orderNumber: o.number, message: `The webhook will land in ${CONFIG.webhookDelay} ms. Poll GET /api/v1/orders/${o.number}/status until it leaves pending_payment.` };
  });

  // Redirect payments (PayPal, wallets): a hosted page with Approve and Decline
  app.on('GET', '/mock-gateway/pay', (c) => {
    const o = db.orders.find((x) => x.payment.clientSecret === c.q('secret')) || fail(404, 'not_found', 'Unknown payment.');
    const form = (outcome, label, style) => `<form method="post" action="/mock-gateway/pay" style="margin-top:12px"><input type="hidden" name="secret" value="${esc(c.q('secret'))}"><input type="hidden" name="returnUrl" value="${esc(c.q('returnUrl', ''))}"><input type="hidden" name="outcome" value="${outcome}"><button style="width:100%;height:48px;font:inherit;font-weight:600;cursor:pointer;${style}">${label}</button></form>`;
    c.html(pageShell('Mock payment', `<p style="font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#707070">Mock ${esc(o.payment.method)} · not a real payment</p>
      <h1 style="font-size:24px;margin:8px 0">Pay $${(o.totals.total / 100).toFixed(2)} to Sorrel</h1><p>Order ${o.number}</p>
      ${form('success', 'Approve payment', 'background:#1b1a16;color:#fff;border:0')}${form('fail', 'Decline', 'background:#fff;color:#1b1a16;border:1px solid #1b1a16')}`));
  });
  app.on('POST', '/mock-gateway/pay', (c) => {
    const o = gatewayPay(need(c.body, 'secret').secret, { outcome: c.body.outcome }, () => save());
    const back = c.body.returnUrl;
    if (!back) return c.html(pageShell('Mock payment', `<h1 style="font-size:24px">Done</h1><p>Order ${o.number}: ${esc(c.body.outcome)}. No returnUrl was given, so there is nowhere to send you.</p>`));
    const url = new URL(back);
    url.searchParams.set('order', o.number);
    url.searchParams.set('token', o.guestToken);
    c.status = 303;
    c.res.setHeader('Location', url.toString());
    c.html('');
  });

  /* ---- Webhooks ------------------------------------------------------------ */

  // Fire one by hand to test a state the gateway page can't reach:
  //   curl -X POST localhost:4000/webhooks/payments/mock -H 'Content-Type: application/json' \
  //        -d '{"type":"payment.failed","gatewayReference":"mock_48228"}'
  app.on('POST', '/webhooks/payments/:provider', (c) => applyWebhook(need(c.body, 'type', 'gatewayReference')));
  app.on('POST', '/webhooks/shipping/:carrier', (c) => {
    const b = need(c.body, 'trackingNumber', 'status');
    const o = db.orders.find((x) => x.tracking?.number === b.trackingNumber);
    if (o && b.status === 'delivered' && o.fulfilmentStatus === 'shipped') {
      o.fulfilmentStatus = 'delivered';
      o.events.unshift({ kind: 'deliver', title: 'Delivered', detail: 'Confirmed by the carrier', actor: null, at: new Date().toISOString() });
    }
    return { order: o?.number || null };
  });
  app.on('POST', '/webhooks/email', () => ({ received: true }));

  /* ---- Pretend file storage ------------------------------------------------ */

  // Accepts any upload and keeps nothing. Lets the admin's upload flow run end to end.
  app.on('PUT', '/mock-storage/:id', () => ({ stored: true }));

  /* ---- Developer helpers --------------------------------------------------- */

  app.on('GET', '/__mock/routes', () => app.routes.map((r) => `${r.method.padEnd(6)} ${r.path}`));
  app.on('GET', '/__mock/accounts', () => ({
    note: 'Seeded test accounts. Every customer shares one password; every staff account shares another.',
    customers: db.users.filter((u) => !u.isStaff).slice(0, 3).map((u) => ({ email: u.email, password: PASSWORDS.customer })),
    staff: db.users.filter((u) => u.isStaff).map((u) => ({ email: u.email, role: u.role, password: PASSWORDS.staff, code: PASSWORDS.code })),
    promoCodes: db.discounts.map((d) => d.code),
    cards: { succeeds: '4242 4242 4242 4242', declines: '4000 0000 0000 0002' },
  }));
  // Emails the server "sent": password-reset and verification tokens are in here
  app.on('GET', '/__mock/outbox', () => ({ results: db.outbox }));
  app.on('POST', '/__mock/reset', () => { reset(); return { reset: true, products: db.products.length, orders: db.orders.length }; });
}
