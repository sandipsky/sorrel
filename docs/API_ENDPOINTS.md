# API endpoints

**Status:** Draft 1.0 · December 2026
**Read with:** [`IMPLEMENTATION_GUIDE.md`](IMPLEMENTATION_GUIDE.md) for how the backend is built. The data shapes (`Product`, `Cart`, `Order`…) are defined in [`../docs/REQUIREMENTS.md`, section 8](../docs/REQUIREMENTS.md#8-data-model).

Every endpoint the Django backend exposes: the public API used by the storefront, the staff API used by the admin, and the webhooks called by outside services. Once the backend exists, the generated OpenAPI schema at `/api/v1/schema/` is the exact reference; this document is the plan it is built from.

## Contents

1. [Conventions](#1-conventions)
2. [Storefront API](#2-storefront-api)
   - [Session and sign-in](#21-session-and-sign-in) · [Catalogue](#22-catalogue) · [Content](#23-content) · [Bag](#24-bag) · [Checkout](#25-checkout) · [Orders](#26-orders) · [Account](#27-account) · [Wishlist](#28-wishlist) · [Reviews](#29-reviews) · [Other](#210-other)
3. [Staff API](#staff-api)
   - [Session](#31-session) · [Dashboard](#32-dashboard) · [Orders](#33-orders) · [Products](#34-products) · [Customers](#35-customers) · [Discounts](#36-discounts) · [Content](#37-content) · [Settings and staff](#38-settings-and-staff) · [Exports and audit](#39-exports-and-audit)
4. [Webhooks](#4-webhooks)
5. [Error codes](#5-error-codes)
6. [Examples](#6-examples)

---

## 1. Conventions

| Topic | Rule |
|---|---|
| Base URL | `https://api.example.com/api/v1` for the storefront; `/api/v1/admin` for staff. Paths below are relative to these. |
| Format | JSON in and out, UTF-8. Field names are `camelCase` in JSON (converted from Python's `snake_case` by a renderer), to match the TypeScript types. |
| Sign-in | A session cookie, set by the sign-in endpoints. The browser sends it automatically; front ends call with credentials included. |
| CSRF | Every `POST`, `PUT`, `PATCH` and `DELETE` needs an `X-CSRFToken` header whose value is the `csrftoken` cookie. Call `GET /auth/csrf` once to receive the cookie. |
| Bag | Guests are identified by an http-only `cart` cookie that the server sets on the first bag write. |
| Money | `{ "amount": 18900, "currency": "USD" }`: an integer in the smallest unit. Never a decimal. |
| Dates | ISO 8601 in UTC: `2026-12-06T13:42:00Z`. |
| Ids | Products by `slug`, orders by `number` (`SR-48231`), everything else by UUID. |
| Idempotency | `POST /checkout/complete` and staff refund requests need an `Idempotency-Key` header (a UUID made by the client). Repeating a request with the same key returns the first result. |
| Conflicts | Staff edits send back the record's `updatedAt`. If it has changed, the answer is `409 conflict`. |
| Rate limits | A throttled request gets `429` and a `Retry-After` header. Limits are in the implementation guide, section 7. |
| Caching | Catalogue and content responses carry `Cache-Control` and an `ETag`. Bag, checkout, account and staff responses are `no-store`. |

**Access levels used in the tables**

| Mark | Means |
|---|---|
| Public | Anyone, signed in or not |
| Customer | A signed-in customer |
| Staff: *permission* | A signed-in member of staff with two-step sign-in and that permission |

**Paging**

Storefront lists use a cursor, which suits "load more":

```json
{ "results": [ … ], "nextCursor": "cD0yMDI2…", "total": 86 }
```

Staff lists use page numbers, and include the tab counts so the tabs need no second request:

```json
{ "results": [ … ], "count": 312, "page": 2, "pageSize": 25, "counts": { "all": 312, "unfulfilled": 3, "unpaid": 2 } }
```

**Errors**

Every error has the same shape. `fields` appears only for validation errors and maps each field to its messages.

```json
{ "code": "validation_error", "message": "Check the highlighted fields.", "fields": { "postalCode": ["Enter a valid postal code."] } }
```

| Status | When |
|---|---|
| `200` `201` `204` | Success; created; success with nothing to return |
| `400` | The request is malformed or fails validation |
| `401` | Not signed in, or the session expired |
| `403` | Signed in but not allowed; or the CSRF token is missing or wrong |
| `404` | No such record, or not one this user may see |
| `409` | The record changed, the action is not allowed in the current state, or stock ran out |
| `422` | Understood, but a business rule refused it (an invalid promo code) |
| `429` | Too many requests |
| `5xx` | A fault on the server; safe to retry a `GET` |

> The requirements document described errors as `{ code, message, field? }`. This document replaces the single `field` with the `fields` map, which can carry more than one error at once. The storefront's adapter should read `fields`.

---

## 2. Storefront API

### 2.1 Session and sign-in

| Method | Path | Access | Does |
|---|---|---|---|
| `GET` | `/auth/csrf` | Public | Sets the `csrftoken` cookie. Returns `204`. |
| `POST` | `/auth/register` | Public | Body `email`, `password`, `firstName`, `lastName`, `marketing`. Creates the account, signs in, sends a verification email. Returns the customer. |
| `POST` | `/auth/login` | Public | Body `email`, `password`. Signs in and merges the guest bag and wishlist. Returns the customer. |
| `POST` | `/auth/logout` | Customer | Ends the session. `204`. |
| `POST` | `/auth/forgot-password` | Public | Body `email`. Always `204`, whether or not the address exists. |
| `POST` | `/auth/reset-password` | Public | Body `token`, `password`. Sets the password and signs in. |
| `POST` | `/auth/verify-email` | Public | Body `token`. Marks the address verified. |
| `POST` | `/auth/resend-verification` | Customer | Sends the email again. `204`. |

### 2.2 Catalogue

| Method | Path | Access | Does |
|---|---|---|---|
| `GET` | `/products` | Public | The listing. Returns `ListingResponse`: product cards, total, facets, next cursor. |
| `GET` | `/products/{slug}` | Public | One full product: options, variants with price and stock, images, details, rating, SEO fields. |
| `GET` | `/products/{slug}/related` | Public | Up to four product cards. |
| `GET` | `/products/{slug}/reviews` | Public | Reviews, with the rating breakdown on the first page. |
| `POST` | `/products/{slug}/notify` | Public | Body `variantId`, `email`. Asks for an email when that size is back. `204`. |
| `GET` | `/categories` | Public | Categories in display order, with the label to use for each department. |
| `GET` | `/search/suggest` | Public | `?q=`. Up to four product cards plus matching categories. |
| `GET` | `/size-guides/{id}` | Public | A size chart. |

**Query parameters for `GET /products`**

| Parameter | Example | Notes |
|---|---|---|
| `department` | `women` | `women`, `men`. Unisex products appear in both. |
| `category` | `knitwear` | A category slug. Repeat for several. |
| `size` | `M` | Repeatable. Matches products with that size in stock when `inStock` is set, otherwise any. |
| `color` | `olive` | A colour slug. Repeatable. |
| `priceMin` · `priceMax` | `5000` · `15000` | Minor units |
| `sale` | `true` | Only products with a compare-at price |
| `inStock` | `true` | Hide sold-out products |
| `q` | `wool coat` | Search term |
| `sort` | `newest` | `featured` (default), `newest`, `price_asc`, `price_desc`, `rating` |
| `collection` | `new`, `best` | The home page's "Trending now" and "Best selling" rows |
| `cursor` · `limit` | | `limit` defaults to 24, at most 48 |

A product card (`ProductSummary`) carries only what the grid needs: `slug`, `name`, `department`, `category`, `price`, `compareAtPrice`, `badge` (`new`, `bestseller`, `sale`, `low_stock`, `sold_out`), `colors`, `image`, `hoverImage`, `rating`.

### 2.3 Content

| Method | Path | Access | Does |
|---|---|---|---|
| `GET` | `/navigation` | Public | Header links, mobile menu, footer columns. |
| `GET` | `/content/home` | Public | The home page's sections, in order, each with its type and fields. Only published content. |
| `GET` | `/content/announcement` | Public | The announcement bar's messages, or an empty list when it is off. |
| `GET` | `/pages/{slug}` | Public | A content page: story, help, shipping, returns, privacy, terms. |
| `GET` | `/content/{key}?preview={token}` | Public with a token | The unpublished draft, for the admin's "Preview" link. |

### 2.4 Bag

Every bag endpoint returns the whole updated `Cart`, totals included, so the storefront never has to add anything up.

| Method | Path | Access | Does |
|---|---|---|---|
| `GET` | `/cart` | Public | The current bag. An empty bag is returned if there is none; nothing is created until the first write. |
| `POST` | `/cart/lines` | Public | Body `variantId`, `quantity`. Adds, or increases the line if the variant is already there. |
| `PATCH` | `/cart/lines/{lineId}` | Public | Body `quantity`, or `variantId` to change size or colour. |
| `DELETE` | `/cart/lines/{lineId}` | Public | Removes the line. |
| `POST` | `/cart/promo` | Public | Body `code`. Applies a discount code. |
| `DELETE` | `/cart/promo` | Public | Removes the code. |
| `PATCH` | `/cart` | Public | Body `giftNote`, `orderNote`. |

### 2.5 Checkout

Checkout works on the current bag. Each step returns the updated `Cart`.

| Method | Path | Access | Does |
|---|---|---|---|
| `PUT` | `/checkout/contact` | Public | Body `email`, `marketing`. |
| `PUT` | `/checkout/address` | Public | Body `shipping`, and `billing` if different. Validates the address and recalculates tax. |
| `GET` | `/checkout/shipping-methods` | Public | Methods available for the address and bag, each with a price and delivery estimate. |
| `PUT` | `/checkout/shipping-method` | Public | Body `id`. |
| `GET` | `/checkout/payment-methods` | Public | The payment methods available for the country and total. |
| `POST` | `/checkout/complete` | Public | Header `Idempotency-Key`. Body `paymentMethod`, `returnUrl`. Places the order and starts the payment. Returns `CheckoutResult`. |

`CheckoutResult` is the order plus what the browser must do next:

| `next.type` | Meaning | The browser then |
|---|---|---|
| `confirmed` | Nothing more is needed (cash on delivery) | Shows the confirmation page |
| `client_secret` | The gateway's card fields need this value | Confirms the payment with the gateway's script, then polls the order status |
| `redirect` | Pay on the gateway's page | Goes to `next.url`; the gateway sends the customer back to `returnUrl` |

### 2.6 Orders

| Method | Path | Access | Does |
|---|---|---|---|
| `GET` | `/orders/{number}/status` | Public with `?token=`, or the customer who owns it | The order with its current status. Polled by the payment return page until it leaves `pending_payment`. |
| `POST` | `/orders/{number}/retry-payment` | As above | Body `paymentMethod`, `returnUrl`. Starts a new payment for an order whose payment failed. Returns `CheckoutResult`. |
| `GET` | `/orders/lookup` | Public | `?number=&email=`. Emails a link to the order page. Always `204`. |

### 2.7 Account

| Method | Path | Access | Does |
|---|---|---|---|
| `GET` | `/me` | Public | The signed-in customer, or `{ "customer": null }` for a guest. Called once when the app starts. |
| `PATCH` | `/me` | Customer | Name, saved sizes, email preferences. |
| `POST` | `/me/email` | Customer | Body `email`, `password`. Starts an email change; confirmed by a link sent to the new address. |
| `POST` | `/me/password` | Customer | Body `currentPassword`, `newPassword`. Signs out every other session. |
| `GET` · `POST` | `/me/addresses` | Customer | List; add. |
| `PATCH` · `DELETE` | `/me/addresses/{id}` | Customer | Edit, set as default; remove. |
| `GET` | `/me/orders` | Customer | Order history, newest first, paged. |
| `GET` | `/me/orders/{number}` | Customer | One order with lines, totals, tracking and timeline. |
| `POST` | `/me/orders/{number}/return` | Customer | Body `lines`, `reason`. Asks for a return within 30 days of delivery. Returns the return instructions. |
| `POST` | `/me/export` | Customer | Emails a copy of the customer's data. `202`. |
| `DELETE` | `/me` | Customer | Body `password`. Deletes the account and anonymises its orders. |

### 2.8 Wishlist

Guests keep their wishlist on the device; it is merged on sign-in.

| Method | Path | Access | Does |
|---|---|---|---|
| `GET` | `/me/wishlist` | Customer | Product cards. |
| `PUT` | `/me/wishlist/{slug}` | Customer | Saves a product. Safe to repeat. |
| `DELETE` | `/me/wishlist/{slug}` | Customer | Removes it. |
| `POST` | `/me/wishlist/merge` | Customer | Body `slugs`. Adds the device's list after sign-in. |

### 2.9 Reviews

| Method | Path | Access | Does |
|---|---|---|---|
| `GET` | `/products/{slug}/reviews` | Public | `?sort=newest|helpful|highest|lowest&rating=&cursor=`. |
| `POST` | `/products/{slug}/reviews` | Customer who bought it | Body `rating`, `title`, `body`, `fit`. Held for moderation. |
| `POST` | `/reviews/{id}/helpful` | Public | One vote per visitor. |

### 2.10 Other

| Method | Path | Access | Does |
|---|---|---|---|
| `POST` | `/newsletter` | Public | Body `email`, `source`. `204`, the same whether or not the address was already signed up. |
| `POST` | `/contact` | Public | Body `name`, `email`, `orderNumber`, `message`. |
| `GET` | `/config` | Public | Currency, free-shipping threshold, supported countries, the gateway's publishable key. |
| `GET` | `/schema/` | Public on staging only | The OpenAPI schema. |
| `GET` | `/healthz` (not under `/api/v1`) | Public | `200` when the database and cache answer. |

---

<a id="staff-api"></a>

## 3. Staff API

All paths are under `/api/v1/admin`. Every endpoint needs a staff session with two-step sign-in. Every write is recorded in the audit log.

### 3.1 Session

| Method | Path | Access | Does |
|---|---|---|---|
| `POST` | `/auth/login` | Public | Body `email`, `password`. Starts a half-signed-in session and returns `{ "next": "verify" }`. |
| `POST` | `/auth/verify` | Half-signed-in | Body `code` (6 digits). Completes sign-in. Returns the staff user. |
| `POST` | `/auth/logout` | Staff | `204`. |
| `GET` | `/me` | Staff | Name, role, and the list of permissions the admin uses to show and hide things. |
| `GET` | `/notifications` | Staff | Unread items: new orders, failed payments, low stock. |
| `GET` | `/search` | Staff | `?q=`. Orders, products and customers matching a term, for the top bar. |

### 3.2 Dashboard

| Method | Path | Access | Does |
|---|---|---|---|
| `GET` | `/dashboard` | Staff: any | `?days=7|14|30`. Net sales, orders, average order and conversion, each with its change from the previous period; the daily sales series; to-do counts; low stock; top products; recent orders. |

### 3.3 Orders

| Method | Path | Access | Does |
|---|---|---|---|
| `GET` | `/orders` | Staff: view orders | `?tab=&q=&payment=&fulfilment=&from=&to=&ordering=&page=`. Returns rows and tab counts. |
| `GET` | `/orders/{number}` | Staff: view orders | The order, its customer, timeline, notes, and `allowedActions`. |
| `POST` | `/orders/{number}/actions/{action}` | Staff: depends on the action | Runs one transition. Returns the updated order. `409 not_allowed` if the state no longer permits it. |
| `POST` | `/orders/bulk-action` | Staff: fulfil orders | Body `action`, `numbers`. Returns `{ "done": [...], "skipped": [{ "number", "reason" }] }`. |
| `POST` | `/orders/{number}/notes` | Staff: view orders | Body `body`. Adds an internal note. |
| `GET` | `/orders/{number}/packing-slip` | Staff: fulfil orders | A printable page. |
| `POST` | `/orders` | Staff: manage orders | Creates a draft order by hand (phone orders). |

**Actions**

| `{action}` | Body | Permission |
|---|---|---|
| `pay` | — | Manage orders |
| `ship` | `carrier`, `trackingNumber`, `notifyCustomer` | Fulfil orders |
| `deliver` | — | Fulfil orders |
| `receive_return` | `restock` | Fulfil orders |
| `refund` | `reason`, `notifyCustomer`; header `Idempotency-Key` | Refund orders |
| `cancel` | `reason`, `notifyCustomer` | Refund orders |

When each is allowed is in [the admin plan, section 8](../docs/ADMIN_IMPLEMENTATION_PLAN.md#8-order-states).

### 3.4 Products

| Method | Path | Access | Does |
|---|---|---|---|
| `GET` | `/products` | Staff: view products | `?tab=&q=&category=&status=&stock=&ordering=&page=`. Rows with stock totals; tab counts. |
| `POST` | `/products` | Staff: edit products | Creates a draft. |
| `GET` | `/products/{id}` | Staff: view products | Everything the editor shows, cost price included. |
| `PATCH` | `/products/{id}` | Staff: edit products | Body includes `updatedAt`. Saves the editor. |
| `DELETE` | `/products/{id}` | Staff: edit products | Archives the product. |
| `POST` | `/products/{id}/duplicate` | Staff: edit products | Copies it as a draft. |
| `POST` | `/products/bulk-action` | Staff: edit products | Body `action` (`activate`, `draft`, `archive`), `ids`. |
| `POST` | `/products/{id}/media` | Staff: edit products | Body `filename`, `contentType`, `size`. Returns a signed upload URL and a `mediaId`. |
| `POST` | `/products/{id}/media/{mediaId}/confirm` | Staff: edit products | Call after the upload. Body `alt`, `colorId`. |
| `PUT` | `/products/{id}/media/order` | Staff: edit products | Body `ids`, in the new order. |
| `PATCH` · `DELETE` | `/products/{id}/media/{mediaId}` | Staff: edit products | Edit alt text or colour; remove. |
| `PUT` | `/products/{id}/options` | Staff: edit products | Body `colorIds`, `sizes`. Creates and deactivates variants to match. |
| `PATCH` | `/variants/{id}` | Staff: edit products | `price`, `compareAtPrice`, `sku`. |
| `POST` | `/variants/{id}/stock` | Staff: edit products | Body `delta` or `setTo`, `reason`. Adjusts stock and records the movement. |
| `GET` | `/categories` · `/colours` | Staff: view products | For the editor's pickers. |

### 3.5 Customers

| Method | Path | Access | Does |
|---|---|---|---|
| `GET` | `/customers` | Staff: view customers | `?segment=&q=&ordering=&page=`. Name, email, city, order count, total spent. |
| `GET` | `/customers/{id}` | Staff: view customers | Profile, addresses, order history, totals. |
| `PATCH` | `/customers/{id}` | Staff: view customers | Internal note and tags only. Staff cannot change a customer's email or password. |

### 3.6 Discounts

| Method | Path | Access | Does |
|---|---|---|---|
| `GET` | `/discounts` | Staff: manage discounts | `?status=&q=&page=`. Codes with status, usage and dates. |
| `POST` | `/discounts` | Staff: manage discounts | Creates a code. |
| `GET` · `PATCH` | `/discounts/{id}` | Staff: manage discounts | Read; edit. A code that has been used can change its dates and limit, not its value. |
| `DELETE` | `/discounts/{id}` | Staff: manage discounts | Deactivates it. |

### 3.7 Content

| Method | Path | Access | Does |
|---|---|---|---|
| `GET` | `/content/{key}` | Staff: edit content | The draft and the published version of `home`, `announcement` or `navigation`. |
| `PUT` | `/content/{key}` | Staff: edit content | Saves the draft. |
| `POST` | `/content/{key}/publish` | Staff: edit content | Makes the draft live and clears the storefront's cache for it. |
| `POST` | `/content/{key}/preview-link` | Staff: edit content | Returns a storefront URL that shows the draft for one hour. |
| `POST` | `/content/media` | Staff: edit content | A signed upload URL for a content image. |
| `GET` · `POST` | `/pages` | Staff: edit content | List and create content pages. |
| `GET` · `PATCH` · `DELETE` | `/pages/{id}` | Staff: edit content | |

### 3.8 Settings and staff

| Method | Path | Access | Does |
|---|---|---|---|
| `GET` · `PATCH` | `/settings/general` | Staff: owner | Shop name, contact email, currency display, low-stock threshold. |
| `GET` · `PATCH` | `/settings/shipping` | Staff: owner | Methods, prices, free-shipping threshold, countries. |
| `GET` · `PATCH` | `/settings/taxes` | Staff: owner | Rates by region; whether prices include tax. |
| `GET` · `PATCH` | `/settings/payments` | Staff: owner | Which payment methods are on. Gateway keys are set in the environment, never here. |
| `GET` · `POST` | `/staff` | Staff: owner | List; invite by email with a role. |
| `PATCH` · `DELETE` | `/staff/{id}` | Staff: owner | Change role; deactivate. An owner cannot remove the last owner. |
| `POST` | `/staff/{id}/reset-two-step` | Staff: owner | Clears a lost authenticator so the person can set it up again. |

### 3.9 Exports and audit

| Method | Path | Access | Does |
|---|---|---|---|
| `POST` | `/exports` | Staff: matching view permission | Body `type` (`orders`, `products`, `customers`), and the same filters as the list. Queues a CSV and emails a link. `202`. |
| `GET` | `/audit-log` | Staff: owner | `?actor=&model=&from=&to=&page=`. Who changed what, with before and after values. |

---

## 4. Webhooks

Called by outside services, not by a browser. They sit outside `/api/v1`, take no cookie, and are trusted only after their signature is checked.

| Method | Path | From | Does |
|---|---|---|---|
| `POST` | `/webhooks/payments/{provider}` | The payment gateway | Verifies the signature, stores the event, ignores one it has already seen, then marks the payment paid, failed or refunded and runs the matching order transition. Answers `200` at once; slow work happens in a background job. |
| `POST` | `/webhooks/shipping/{carrier}` | The carrier | A tracking update. "Delivered" runs the `deliver` transition. |
| `POST` | `/webhooks/email` | The email provider | Bounces and complaints. Marks the address so it is not emailed again. |

A webhook with a bad signature gets `400` and is logged. An event for an unknown order gets `200`, so the sender stops retrying, and raises an alert.

---

## 5. Error codes

The `code` field is stable and is what front ends branch on. `message` is written for people and may change.

| Code | Status | Meaning |
|---|---|---|
| `validation_error` | 400 | One or more fields are wrong; see `fields` |
| `not_authenticated` | 401 | Sign in first, or the session expired |
| `invalid_credentials` | 401 | Wrong email or password. The same answer for an unknown email. |
| `two_step_required` · `two_step_invalid` | 401 | Staff sign-in needs the code; the code was wrong |
| `permission_denied` | 403 | Signed in, but this role cannot do that |
| `csrf_failed` | 403 | The CSRF header is missing or stale; fetch `/auth/csrf` and retry |
| `not_found` | 404 | No such record |
| `conflict` | 409 | The record changed since it was loaded; reload and try again |
| `not_allowed` | 409 | The order's state does not permit this action |
| `out_of_stock` | 409 | Not enough stock. `fields` names the lines and what is left. |
| `cart_empty` | 409 | Checkout was attempted with nothing in the bag |
| `checkout_incomplete` | 409 | Contact, address or shipping method is missing |
| `price_changed` | 409 | A price changed since the bag was last shown; the response carries the new bag |
| `promo_invalid` | 422 | No such code |
| `promo_expired` · `promo_not_started` | 422 | Outside its dates |
| `promo_minimum` | 422 | The bag is under the code's minimum; the message says by how much |
| `promo_used_up` · `promo_already_used` | 422 | The code hit its limit; this customer has used it |
| `promo_not_applicable` | 422 | Nothing in the bag qualifies |
| `address_invalid` | 422 | The address could not be verified or is outside delivery areas |
| `payment_failed` | 422 | The gateway declined. `reason` gives a customer-safe explanation. |
| `payment_method_unavailable` | 422 | That method is not offered for this country or total |
| `return_window_closed` | 422 | More than 30 days since delivery |
| `email_taken` | 422 | An account with this email exists; the message suggests signing in |
| `token_invalid` | 422 | A reset, verification or preview link is wrong or expired |
| `rate_limited` | 429 | Slow down; see `Retry-After` |
| `server_error` | 500 | A fault on the server |

---

## 6. Examples

### List products

```http
GET /api/v1/products?department=women&category=knitwear&sale=true&sort=price_asc&limit=24
```

```json
{
  "results": [
    {
      "slug": "loopback-sweatshirt",
      "name": "Loopback Sweatshirt",
      "department": "men",
      "category": { "slug": "knitwear", "name": "Knitwear" },
      "price": { "amount": 6200, "currency": "USD" },
      "compareAtPrice": { "amount": 7800, "currency": "USD" },
      "badge": "sale",
      "colors": [{ "slug": "white", "name": "White", "hex": "#ffffff" }],
      "image": { "url": "https://cdn.example.com/p/loopback-1.jpg", "alt": "Loopback Sweatshirt in white", "width": 1200, "height": 1500 },
      "hoverImage": { "url": "https://cdn.example.com/p/loopback-2.jpg", "alt": "", "width": 1200, "height": 1500 },
      "rating": { "average": 4.5, "count": 156 }
    }
  ],
  "total": 3,
  "facets": [
    { "key": "size", "options": [{ "value": "M", "label": "M", "count": 3 }] },
    { "key": "color", "options": [{ "value": "white", "label": "White", "count": 1 }] }
  ],
  "nextCursor": null
}
```

### Add to the bag

```http
POST /api/v1/cart/lines
X-CSRFToken: 9f2c…
Content-Type: application/json

{ "variantId": "0b7e6c1e-5a0f-4f6e-9a55-2f1d1a7c9e10", "quantity": 1 }
```

```json
{
  "id": "5d1c8a3e-…",
  "lines": [
    {
      "id": "a41f…",
      "variantId": "0b7e6c1e-…",
      "productSlug": "waxed-field-jacket",
      "name": "Waxed Field Jacket",
      "colorName": "Olive",
      "size": "M",
      "image": { "url": "https://cdn.example.com/p/waxed-1.jpg", "alt": "Waxed Field Jacket in olive", "width": 1200, "height": 1500 },
      "quantity": 1,
      "unitPrice": { "amount": 24800, "currency": "USD" },
      "lineTotal": { "amount": 24800, "currency": "USD" },
      "maxQuantity": 7,
      "notice": null
    }
  ],
  "promoCode": null,
  "totals": {
    "subtotal": { "amount": 24800, "currency": "USD" },
    "discount": { "amount": 0, "currency": "USD" },
    "shipping": null,
    "tax": { "amount": 0, "currency": "USD" },
    "taxIsEstimate": true,
    "fees": [],
    "total": { "amount": 24800, "currency": "USD" },
    "itemCount": 1,
    "freeShippingRemaining": { "amount": 0, "currency": "USD" }
  },
  "updatedAt": "2026-12-06T13:40:11Z"
}
```

If the size has just sold out:

```json
{ "code": "out_of_stock", "message": "Size M has just sold out.", "fields": { "variantId": ["0 left"] } }
```

### Place the order

```http
POST /api/v1/checkout/complete
X-CSRFToken: 9f2c…
Idempotency-Key: 6c1b2f0e-7a3d-4c55-9a0e-0d5b6a3f2e91
Content-Type: application/json

{ "paymentMethod": "card", "returnUrl": "https://www.example.com/checkout/return" }
```

```json
{
  "order": { "number": "SR-48231", "status": "pending_payment", "guestToken": "k3Jx…", "totals": { "total": { "amount": 15072, "currency": "USD" } } },
  "next": { "type": "client_secret", "provider": "example-gateway", "clientSecret": "pi_…_secret_…" }
}
```

The storefront then polls until the webhook has landed:

```http
GET /api/v1/orders/SR-48231/status?token=k3Jx…
```

```json
{ "number": "SR-48231", "status": "confirmed", "payment": { "method": "card", "status": "paid", "brand": "visa", "last4": "4242" } }
```

### Ship an order (staff)

```http
GET /api/v1/admin/orders/SR-48231
```

```json
{
  "number": "SR-48231",
  "paymentStatus": "paid",
  "fulfilmentStatus": "unfulfilled",
  "stage": { "label": "Ready to fulfil", "text": "Paid and waiting to be packed." },
  "allowedActions": ["ship", "refund", "cancel"],
  "updatedAt": "2026-12-06T13:43:02Z"
}
```

```http
POST /api/v1/admin/orders/SR-48231/actions/ship
X-CSRFToken: 9f2c…
Content-Type: application/json

{ "carrier": "UPS", "trackingNumber": "1Z84A2F003", "notifyCustomer": true }
```

```json
{
  "number": "SR-48231",
  "paymentStatus": "paid",
  "fulfilmentStatus": "shipped",
  "stage": { "label": "In transit", "text": "With the courier. It moves to Delivered when tracking confirms it." },
  "allowedActions": ["deliver"],
  "timeline": [
    { "kind": "ship", "title": "Marked as shipped", "detail": "UPS · tracking 1Z84A2F003 — customer emailed", "actor": "Sam Keller", "at": "2026-12-06T15:10:44Z" }
  ]
}
```

If someone else shipped it first:

```json
{ "code": "not_allowed", "message": "This order has already been shipped." }
```
