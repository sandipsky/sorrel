# Sorrel mock server

A stand-in for the Django API, so the storefront and admin can be built before the real backend exists. It implements the contract in [docs/API_ENDPOINTS.md](../docs/API_ENDPOINTS.md): same paths, same JSON shapes, same error codes, same cookie and CSRF rules. When Django is ready, point the front end at it and nothing else should need to change.

It has no dependencies. You need Node 20 or newer; there is nothing to install.

## Run it

```bash
cd mock-server
npm start          # http://localhost:4000
```

| Command | What it does |
|---|---|
| `npm start` | Runs the server |
| `npm run dev` | Runs it and restarts when a file in this folder changes |
| `npm run reset` | Puts the data back to the seed |
| `npm test` | Runs the end-to-end tests (in memory; your saved data is untouched) |
| `npm run build-seed` | Rebuilds `seed/catalog.json` from the mockup's product data |

| URL | What is there |
|---|---|
| `http://localhost:4000/api/v1` | Storefront API |
| `http://localhost:4000/api/v1/admin` | Staff API |
| `http://localhost:4000/__mock/routes` | Every route the server answers (128) |
| `http://localhost:4000/__mock/accounts` | Test accounts, promo codes and test card numbers |
| `http://localhost:4000/__mock/outbox` | Emails the server "sent", including reset and verification tokens |

Changes you make (bags, orders, edits in the admin) are saved to `data/db.json` and survive a restart. `npm run reset`, or `POST /__mock/reset` while it is running, goes back to the seed.

## Settings

Set these as environment variables, for example `PORT=4100 MOCK_DELAY=0 npm start`.

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `4000` | Port to listen on |
| `MOCK_DELAY` | `150` | Milliseconds added to every API response, so loading states are visible |
| `MOCK_WEBHOOK_DELAY` | `1500` | Milliseconds before a payment result arrives |
| `MOCK_CSRF` | on | `off` stops the server checking the `X-CSRFToken` header |
| `MOCK_PERSIST` | on | `off` keeps changes in memory only |

Two query parameters work on any `/api/` request and are useful for building loading and error states:

- `?__delay=3000` makes that one request slow.
- `?__status=500` (or `429`, `503`, …) makes that one request fail with that status.

## Connecting the React app

The simplest setup is a Vite proxy, so the browser sees one origin, as it will in production:

```ts
// vite.config.ts
export default defineConfig({
  server: {
    proxy: {
      '/api': 'http://localhost:4000',
      '/mock-gateway': 'http://localhost:4000',
    },
  },
});
```

```ts
// src/lib/api.ts
import axios from 'axios';

export const api = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
  xsrfCookieName: 'csrftoken',
  xsrfHeaderName: 'X-CSRFToken',
});
```

Call `GET /auth/csrf` once when the app starts. It sets the `csrftoken` cookie, and Axios then copies it into the `X-CSRFToken` header on every write. A write without the header gets `403 csrf_failed`.

Without a proxy, set `baseURL` to `http://localhost:4000/api/v1`, keep `withCredentials: true`, and add `withXSRFToken: true` (Axios only sends the header to another origin when told to). The server allows any origin and accepts cookies from it.

The session (`sessionid`) and the guest bag (`cart`) are http-only cookies. The front end never reads them; it only has to send credentials.

## Signing in

Open `/__mock/accounts` for the email addresses and passwords. They come from `PASSWORDS` in [src/db.js](src/db.js).

- **Customers.** Ten are seeded, each with past orders and an address. `POST /auth/login` with `email` and `password`.
- **Staff.** Five are seeded, one for each role: owner, manager, fulfilment, catalogue, content. Staff sign-in has two steps: `POST /admin/auth/login`, then `POST /admin/auth/verify` with the six-digit code. `GET /admin/me` returns the role and its permissions; an endpoint the role may not use returns `403 permission_denied`.
- **Password reset and email verification.** The token that would be emailed is printed in the server's terminal and listed at `/__mock/outbox`.

## Paying

`POST /checkout/complete` needs an `Idempotency-Key` header (any UUID) and a body of `{ "paymentMethod": "card" | "paypal" | "wallet" | "cod", "returnUrl": "…" }`. It returns `{ order, next }`. What the front end does next depends on `next.type`:

| `next.type` | Method | What to do |
|---|---|---|
| `confirmed` | Cash on delivery | Nothing. Show the confirmation page. |
| `client_secret` | Card | `POST` `{ clientSecret, cardNumber }` to `next.confirmUrl`. This stands in for the gateway's own script. |
| `redirect` | PayPal, wallet | Send the browser to `next.url`. It shows Approve and Decline buttons, then returns to `returnUrl?order=…&token=…`. |

After that, poll `GET /orders/{number}/status?token={order.guestToken}` until `status` is no longer `pending_payment`. The result arrives after `MOCK_WEBHOOK_DELAY`, as a real gateway's webhook would.

A card number ending `0002` is declined; any other succeeds. A declined order is cancelled and its stock is returned. `POST /orders/{number}/retry-payment` tries again.

Repeating `POST /checkout/complete` with the same `Idempotency-Key` returns the same order rather than creating a second one.

## What is in the data

| | |
|---|---|
| Products | 25, taken from the mockup, with a variant for every colour and size. Some are on sale, some low on stock, some sold out. |
| Categories | 8 |
| Customers | 10 |
| Staff | 5, one for each role |
| Orders | 14 (`SR-48218` to `SR-48231`), covering every payment and fulfilment state |
| Promo codes | `WELCOME10`, `FREESHIP`, `VIP25` (needs a $200 bag), `KNIT20` (not started yet), `AUTUMN15` (expired) |
| Delivery | Standard (free over $150), Express, Collect in store |

Tax is 8% of the bag after discounts.

## Where it differs from the real backend

These are shortcuts in the mock, not decisions about the Django build.

- **Stock** is taken when the order is placed and returned if payment fails. The real backend will reserve stock, then confirm it.
- **Refunds** finish at once. Really, a refund is requested and the gateway confirms it later.
- **Uploads** are accepted and thrown away. A new product image gets a placeholder URL.
- **Dashboard figures** are fixed numbers, not worked out from the orders.
- **Search** is a plain text match on name, category, description and colour.
- **Passwords** are stored as plain text, and the only rule is eight characters or more.
- **Emails** are not sent. They go to the outbox.
- **Rate limits** are not enforced. Use `?__status=429` to see that state.
- **Exports** are accepted and recorded as queued, but no file is ever produced.

## Layout

```
server.js                  builds the app and starts it
src/http.js                router, CORS, CSRF, cookies, error format, settings
src/db.js                  the data: seed, load, save, reset
src/auth.js                sessions, roles and permissions
src/catalog.js             product listing, filters, facets, sorting
src/cart.js                bag, promo codes, totals
src/orders.js              placing orders, payment, the order state machine
src/routes-storefront.js   /api/v1/…
src/routes-admin.js        /api/v1/admin/…
src/routes-mock.js         pretend gateway, webhooks, /__mock helpers
seed/catalog.json          products copied from the mockup
scripts/                   build-seed, reset
test/flow.test.js          end-to-end tests
data/db.json               your saved changes (not in version control)
```

To add or change an endpoint, edit the matching `routes-*.js` file. A handler receives one context object and returns the JSON to send:

```js
api.get('/products/:slug', (c) => detail(findProduct(c.params.slug)));
```

`c.params`, `c.body`, `c.q('name')` and `c.user` hold the request. `fail(404, 'not_found', 'No such product.')` sends an error in the API's format. Returning nothing sends `204`.
