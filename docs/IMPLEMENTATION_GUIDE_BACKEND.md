# Backend implementation guide — Django

**Status:** Draft 1.0 · December 2026
**Read with:** [`API_ENDPOINTS.md`](API_ENDPOINTS.md) for every endpoint; [`../docs/REQUIREMENTS.md`](../docs/REQUIREMENTS.md) for what the shop must do; [`../docs/IMPLEMENTATION_PLAN.md`](../docs/IMPLEMENTATION_PLAN.md) and [`../docs/ADMIN_IMPLEMENTATION_PLAN.md`](../docs/ADMIN_IMPLEMENTATION_PLAN.md) for the two front ends this backend serves.

This guide describes the Django backend behind the Sorrel storefront and admin: one project, one database, one REST API with a public half and a staff half. It is ordered so the storefront can replace its mock data early, and so payments, the riskiest part, are proven before the rest is polished.

## Contents

1. [The approach in brief](#1-the-approach-in-brief)
2. [Stack](#2-stack)
3. [Project layout](#3-project-layout)
4. [Settings and environments](#4-settings-and-environments)
5. [Data model](#5-data-model)
6. [Rules the code must keep](#6-rules-the-code-must-keep)
7. [Sign-in and security](#7-sign-in-and-security)
8. [Building the API](#8-building-the-api)
9. [Payments](#9-payments)
10. [Background jobs and email](#10-background-jobs-and-email)
11. [Images](#11-images)
12. [Listing, filters and search](#12-listing-filters-and-search)
13. [The staff API and Django's admin](#13-the-staff-api-and-djangos-admin)
14. [Phases](#14-phases)
15. [Testing](#15-testing)
16. [Deployment and operations](#16-deployment-and-operations)
17. [Risks](#17-risks)
18. [Launch checklist](#18-launch-checklist)

---

## 1. The approach in brief

1. **One Django project, split into small apps.** Catalogue, bag, checkout, orders, payments and so on each own their models and rules. The API layer is thin and sits on top.
2. **Rules live in service functions, not in views or serializers.** "Add to bag", "place order", "ship order" are plain functions that take arguments, run in a transaction and return a model. Views call them; so do tests, admin actions and background jobs.
3. **The server is the authority on money and stock.** Prices, discounts, shipping, tax and totals are always calculated here. The browser never sends a price.
4. **An order is a snapshot.** Once placed, it copies names, prices and addresses and never reads them from the live catalogue again.
5. **A payment is confirmed by the gateway's webhook, never by the browser.**
6. **The API is described by a schema that the front ends generate their types from.** If the API changes shape, their builds fail before anything ships.
7. **Use Django's own admin from day one.** It manages products and orders while the custom admin is being built, and stays afterwards as the developers' safety net.

## 2. Stack

| Concern | Choice | Why |
|---|---|---|
| Language and framework | **Python** and **Django**, current LTS releases | Decided. |
| API | **Django REST Framework** | Serializers, permissions, throttling and pagination that the rest of this guide leans on |
| API schema | **drf-spectacular** (OpenAPI 3) | Front ends generate TypeScript types from it in CI |
| Database | **PostgreSQL** | Row locks for stock and order changes, full-text search, JSON columns, partial indexes |
| Filtering | **django-filter** | Declarative filters for listings and admin lists |
| Cache, queues, rate limits | **Redis** | One service for three jobs |
| Background jobs | **Celery** with Redis as the broker, **celery-beat** for schedules | Emails, refunds, exports, clean-ups |
| Sign-in | Django sessions and `django.contrib.auth` with a custom user model | Http-only cookies; no tokens in the browser |
| Two-step sign-in for staff | **django-otp** | Authenticator-app codes |
| Cross-origin | **django-cors-headers** | Storefront and admin are on other subdomains |
| Files | **django-storages** with S3-compatible object storage, behind a CDN | Product images never touch the app server's disk |
| Images | **Pillow** for validation; resizing by the CDN or an image service | See section 11 |
| Email | **django-anymail** with a transactional email provider | Provider chosen later; code doesn't change |
| Payments | A small provider interface of our own, one adapter per gateway | The gateway is not decided yet (requirements, decision 3) |
| Tests | **pytest-django**, **factory_boy**, **freezegun** | Fast, readable tests with real database rows |
| Quality | **ruff** (lint and format), **mypy** with `django-stubs` | Enforced in CI |
| Packaging | **uv** with a lock file | Reproducible installs |
| Serving | **gunicorn** behind a reverse proxy; **WhiteNoise** for Django admin's static files | |
| Monitoring | **Sentry** for errors; structured JSON logs; a `/healthz` endpoint | |

Use the current stable release of each. Nothing here depends on a specific version.

> **Why not a ready-made commerce platform?** The requirements document recommended a headless platform (decision 2) because building commerce from scratch is a lot of work: variants, stock, promotions, tax, payments, refunds and an admin. Choosing Django means taking that work on. This guide is scoped to match: one currency, one warehouse, one language, simple promotions. Each of those can be widened later, and section 17 lists what that would cost.

## 3. Project layout

```
backend/
├── manage.py
├── pyproject.toml · uv.lock
├── config/
│   ├── settings/          base.py · dev.py · test.py · production.py
│   ├── urls.py            mounts /api/v1/, /api/v1/admin/, /webhooks/, /healthz, Django admin
│   ├── celery.py
│   └── wsgi.py · asgi.py
├── apps/
│   ├── core/              Money helpers, base models, error handling, pagination, permissions
│   ├── accounts/          User, Address, sign-in, password reset, staff roles
│   ├── catalog/           Category, Colour, Product, Variant, ProductImage, SizeGuide
│   ├── inventory/         stock levels and stock movements
│   ├── cart/              Cart, CartLine, totals calculation
│   ├── promotions/        Discount codes and how they apply
│   ├── shipping/          ShippingMethod, rates, delivery estimates
│   ├── tax/               tax calculation behind one function
│   ├── checkout/          the place-order service
│   ├── orders/            Order, OrderLine, OrderEvent, transitions
│   ├── payments/          Payment, Refund, provider interface, adapters, webhooks
│   ├── reviews/           Review, rating summaries
│   ├── wishlist/
│   ├── content/           home sections, announcement bar, navigation, pages
│   ├── notifications/     email templates and sending
│   └── adminapi/          staff-only views, dashboard queries, audit log
└── tests/                 cross-app flows (a full purchase, a refund)
```

**Inside every app**

```
catalog/
├── models.py
├── services.py        functions that change things, each in a transaction
├── selectors.py       functions that read things: querysets with the right joins
├── api/               serializers.py · views.py · urls.py · filters.py
├── admin.py           Django admin registration
├── tasks.py           Celery tasks (thin: they call services)
└── tests/             test_models.py · test_services.py · test_api.py · factories.py
```

**Rules**

- A view validates input with a serializer, calls one service or selector, and serializes the result. No rules in views.
- A service may call another app's service or selector. It never imports another app's views or serializers.
- `adminapi` contains views only. It reuses the same services as the public API, so a rule can't differ between the two.
- No signals for business logic. If shipping an order must send an email, the `ship` service says so in plain code.

## 4. Settings and environments

- Settings are split by environment and read every secret from environment variables (`django-environ`). Nothing secret is committed.
- `DEBUG` is off everywhere except local development.
- Three environments: **local** (Docker Compose: Postgres, Redis, a mail catcher), **staging** (a copy of production with gateway test keys), **production**.
- A `seed` management command loads the mockup's catalogue (25 products, their colours, sizes and images from `assets/js/data.js`) plus sample customers, orders and discounts, so a fresh database looks like the mockup.

| Variable | Used for |
|---|---|
| `DATABASE_URL` · `REDIS_URL` | Connections |
| `SECRET_KEY` · `ALLOWED_HOSTS` | Django basics |
| `STOREFRONT_ORIGIN` · `ADMIN_ORIGIN` | CORS and CSRF trusted origins; links in emails |
| `SESSION_COOKIE_DOMAIN` | `.example.com`, so the session works on every subdomain |
| `STORAGE_BUCKET` · `STORAGE_KEY` · `STORAGE_SECRET` · `MEDIA_CDN_URL` | Images |
| `EMAIL_PROVIDER_KEY` · `DEFAULT_FROM_EMAIL` | Email |
| `PAYMENT_PROVIDER` · `PAYMENT_SECRET_KEY` · `PAYMENT_WEBHOOK_SECRET` | Gateway |
| `SENTRY_DSN` | Error tracking |
| `CURRENCY` · `FREE_SHIPPING_THRESHOLD` · `LOW_STOCK_AT` | Shop rules that are constants at launch |

## 5. Data model

Conventions for every model:

- **Money** is an integer number of minor units (cents) in a `BigIntegerField` named `*_amount`. The shop has one currency at launch, set in settings; the API still sends `{ "amount": 18900, "currency": "USD" }` so a second currency later doesn't change the contract. Never use floats or `DecimalField` for money.
- **Ids exposed in the API** are UUIDs (or slugs and order numbers), never the auto-increment key.
- Every model has `created_at` and `updated_at`. `updated_at` is what editors send back to detect a conflicting save.
- Deleting is **archiving** wherever an order might point at the row (products, variants, customers, discounts).

### accounts

| Model | Key fields | Notes |
|---|---|---|
| `User` | `email` (unique, the login), `first_name`, `last_name`, `email_verified`, `is_staff`, `size_tops`, `size_bottoms`, `wants_new_collections`, `wants_restock_alerts` | A custom user model from the first migration. Changing it later is painful. |
| `Address` | `user`, name, `line1`, `line2`, `city`, `region`, `postal_code`, `country` (ISO 2), `phone`, `is_default` | One default per user, enforced by a partial unique index |
| Staff roles | Django `Group`s: Owner, Manager, Fulfilment, Catalogue, Content | Permissions attach to groups, never to individuals |

### catalog

| Model | Key fields | Notes |
|---|---|---|
| `Category` | `name`, `slug`, `position`, `label_men` | Eight at launch. `label_men` covers "Shirts & Blouses" showing as "Shirts" for men. |
| `Colour` | `name`, `slug`, `hex` | Shared across products |
| `Product` | `slug` (unique), `name`, `description`, `department` (women, men, unisex), `category`, `badge` (new, bestseller, or empty), `status` (draft, active, archived), `published_at`, materials, fit, `fit_scale`, care, origin, `style_number`, `model_note`, `size_guide`, `seo_title`, `seo_description`, `rating_average`, `rating_count` | "Sale", "Low stock" and "Sold out" are derived from variants, never stored |
| `Variant` | `product`, `colour`, `size`, `size_position`, `sku` (unique), `price_amount`, `compare_at_amount`, `cost_amount`, `is_active` | Unique on (product, colour, size). `compare_at_amount` present and higher than price means on sale. |
| `ProductImage` | `product`, `colour` (optional), `file`, `alt`, `width`, `height`, `position` | First by position is the cover |
| `SizeGuide` | `name`, `rows` (JSON) | |
| `RelatedProduct` | `product`, `related`, `position` | |

### inventory

| Model | Key fields | Notes |
|---|---|---|
| `StockLevel` | `variant` (one-to-one), `on_hand`, `reserved` | Available = `on_hand − reserved`. A check constraint keeps both at zero or above. |
| `StockMovement` | `variant`, `delta`, `reason` (order, cancel, return, adjustment, restock), `order`, `actor`, `created_at` | Append-only. Every change to `on_hand` writes one. |
| `RestockRequest` | `variant`, `email` | "Notify me" on a sold-out size |

### cart and promotions

| Model | Key fields | Notes |
|---|---|---|
| `Cart` | `id` (UUID), `user` (optional), `email`, `marketing_opt_in`, `shipping_address` (JSON), `billing_address` (JSON), `shipping_method`, `discount`, `gift_note`, `order_note`, `status` (open, ordered, abandoned) | Found by a signed http-only cookie for guests, by user for signed-in customers |
| `CartLine` | `cart`, `variant`, `quantity`, `unit_price_seen_amount` | Unique on (cart, variant). The seen price lets the bag tell the customer when a price changed. |
| `Discount` | `code` (unique, upper-case), `kind` (percentage, fixed, free shipping), `value`, `minimum_subtotal_amount`, `starts_at`, `ends_at`, `usage_limit`, `times_used`, `once_per_customer`, `category` (optional), `is_active` | One code per bag |
| `DiscountUse` | `discount`, `order`, `email` | For limits and once-per-customer |

### shipping and tax

| Model | Key fields | Notes |
|---|---|---|
| `ShippingMethod` | `code` (standard, express, pickup), `name`, `price_amount`, `free_over_amount`, `min_days`, `max_days`, `countries`, `is_active` | Standard becomes free over the threshold |
| `TaxRate` | `country`, `region`, `rate` | Used by the simple calculator. `tax.calculate()` is the single entry point, so a tax service can replace the table later. |

### orders

| Model | Key fields | Notes |
|---|---|---|
| `Order` | `id` (UUID), `number` (unique, "SR-48231"), `user` (optional), `email`, `payment_status`, `fulfilment_status`, addresses (JSON snapshots), shipping method snapshot, `discount_code`, all totals as amounts, `currency`, `tracking_carrier`, `tracking_number`, `guest_token`, `idempotency_key` (unique), `placed_at` | Two statuses, as in the admin mockup |
| `OrderLine` | `order`, `variant` (nullable, kept for reports), `product_name`, `colour_name`, `size`, `sku`, `image_url`, `quantity`, `unit_price_amount`, `compare_at_amount`, `line_total_amount` | A snapshot. Never joined back to the catalogue for display. |
| `OrderEvent` | `order`, `kind`, `actor` (optional), `detail` (JSON), `created_at` | The timeline. Written by every transition. |
| `OrderNote` | `order`, `author`, `body` | Staff only |

### payments

| Model | Key fields | Notes |
|---|---|---|
| `Payment` | `order`, `provider`, `method` (card, paypal, wallet, cod), `status`, `amount`, `gateway_reference` (unique), `brand`, `last4` | Never the card number |
| `Refund` | `payment`, `amount`, `status` (pending, succeeded, failed), `gateway_reference`, `reason`, `actor` | |
| `WebhookEvent` | `provider`, `event_id` (unique), `payload` (JSON), `processed_at` | The unique id makes a repeated webhook harmless |

### reviews, wishlist, content, audit

| Model | Key fields | Notes |
|---|---|---|
| `Review` | `product`, `user`, `order_line`, `rating`, `title`, `body`, `size_bought`, `fit`, `helpful_count`, `status` (pending, published, rejected) | Only someone who bought the product can review it |
| `WishlistItem` | `user`, `product` | Unique together |
| `ContentBlock` | `key` (home, announcement, navigation…), `draft` (JSON), `published` (JSON), `published_at` | The admin edits `draft`; "Publish" copies it across |
| `Page` | `slug`, `title`, `body`, `seo_*` | Story, help, legal pages |
| `NewsletterSignup` | `email`, `source` | |
| `AuditLog` | `actor`, `action`, `model`, `object_id`, `before` (JSON), `after` (JSON), `ip`, `created_at` | Every change made through the staff API |

**Indexes to add from the start:** `Product(status, department, category)`, `Product(published_at)`, `Variant(product, is_active)`, `Order(placed_at)`, `Order(payment_status, fulfilment_status)`, `Order(email)`, `OrderEvent(order, created_at)`, and a full-text index on `Product` (section 12).

## 6. Rules the code must keep

### Money and totals

One function, `cart.services.calculate_totals(cart)`, produces every figure the bag, checkout and order show. It is called on every bag response and once more inside the place-order transaction.

```
subtotal   = sum(variant.price × quantity)
discount   = from the code, capped at the subtotal
shipping   = method price, or 0 over the free-shipping threshold, or null if no method yet
tax        = tax.calculate(subtotal − discount + shipping, address)
total      = subtotal − discount + shipping + tax + fees
```

Round once, at the end of each line, to whole minor units. The mockup's arithmetic in `S.cart.totals` (`assets/js/app.js`) is the reference; port its cases into tests.

### Stock

- **Adding to the bag does not hold stock.** The bag only checks that the quantity is available and caps it at `min(10, available)`.
- **Placing an order reserves stock**: inside the transaction, lock the `StockLevel` rows (`select_for_update`, ordered by id to avoid deadlocks), check each, and add to `reserved`. If any line can't be met, fail with `out_of_stock` and name the line.
- **Payment confirmed** turns the reservation into a sale: `on_hand` and `reserved` both go down, and a `StockMovement` is written.
- **Payment failed, order cancelled, or the reservation is 30 minutes old with no payment**: `reserved` goes back down. A scheduled job handles the last case.
- **Return received**: `on_hand` goes up.

### Orders

- The order number comes from a database sequence, so two orders can never share one.
- `checkout.services.place_order(cart, idempotency_key)` is the only way an order is created. It recalculates totals, reserves stock, copies everything into `Order` and `OrderLine`, marks the cart ordered and starts the payment. A second call with the same key returns the first order.
- Statuses change only through `orders/transitions.py`. The table of actions (`pay`, `ship`, `deliver`, `receive_return`, `refund`, `cancel`), when each is allowed and what it does is in [the admin plan, section 8](../docs/ADMIN_IMPLEMENTATION_PLAN.md#8-order-states). Each runs under a row lock and writes an `OrderEvent`.
- The customer sees one status, derived from the two stored ones:

| Stored payment | Stored fulfilment | Customer sees |
|---|---|---|
| pending | unfulfilled | `pending_payment` |
| paid | unfulfilled | `confirmed` |
| paid | shipped | `shipped` |
| paid | delivered | `delivered` |
| failed, or anything | cancelled | `cancelled` |
| refunded | returned, or cancelled after payment | `refunded` |

The requirements also list `packed`. It is left out at launch; add it as a fulfilment step later if the warehouse wants it.

### Bags

- A guest's bag is found by a signed, http-only `cart` cookie that holds the bag's UUID. It lasts 30 days.
- On sign-in, the guest bag is merged into the customer's saved bag: quantities add up, capped by stock.
- Every bag response includes a `notice` on any line whose price changed or whose stock ran low or out since it was added.

## 7. Sign-in and security

- **Sessions, not tokens.** Customers and staff sign in with email and password and get Django's session cookie: `HttpOnly`, `Secure`, `SameSite=Lax`, on the parent domain so `www`, `admin` and `api` all share it.
- **CSRF.** Every write needs the `X-CSRFToken` header. The front ends read the token from the `csrftoken` cookie, which `GET /api/v1/auth/csrf` sets. `CSRF_TRUSTED_ORIGINS` lists the two front-end origins.
- **CORS.** Only the storefront and admin origins, with credentials allowed. Never `*`.
- **Passwords.** Argon2 hashing; Django's validators; reset links that expire in one hour and work once. Sign-in, registration and "forgot password" all answer the same way whether or not the email exists.
- **Staff.** Must have a confirmed `django-otp` device; a permission class on every staff view checks `is_staff`, the device and the group permission. Sessions last 12 hours, 30 minutes idle.
- **Rate limits** (DRF throttles on Redis): sign-in 5 a minute per address and per email; password reset 3 an hour; promo codes 10 a minute per bag; checkout complete 5 a minute; everything else 120 a minute for guests.
- **Guest order lookup** needs the order's `guest_token`, a long random value sent only in the confirmation email and the checkout response.
- **Personal data.** Serializers for staff roles without the Customers permission leave out email and phone. Customers can export and delete their account; deletion anonymises their orders and keeps the financial record.
- **Never stored:** card numbers, security codes, gateway secret keys in the database.
- **Headers:** HSTS, `X-Content-Type-Options`, a strict `Referrer-Policy`, and `SECURE_PROXY_SSL_HEADER` set correctly behind the proxy.

## 8. Building the API

The full list of endpoints, shapes and error codes is in [`API_ENDPOINTS.md`](API_ENDPOINTS.md). How to build them:

- **URLs:** `/api/v1/…` for the storefront, `/api/v1/admin/…` for staff. Each app has its own `api/urls.py`, included from `config/urls.py`.
- **Views:** plain `APIView` or `GenericAPIView` classes, one per endpoint. Avoid `ModelViewSet` for anything with rules: it makes it too easy to expose an update that skips a service.
- **Serializers:** separate ones for input and output. Output serializers are read-only and built for a screen (`ProductCardSerializer`, `ProductDetailSerializer`). A `MoneyField` turns `price_amount` into `{ amount, currency }`.
- **Errors:** one exception handler in `core` turns every error, including DRF's validation errors and our own `ServiceError(code, message)`, into the single error shape.
- **Pagination:** cursor pagination for storefront listings and reviews (stable under "load more"); page-number pagination for admin lists (staff jump to a page).
- **Queries:** every list view's queryset comes from a selector that uses `select_related` and `prefetch_related`. A test asserts the query count of each list endpoint so it can't creep up.
- **Schema:** `drf-spectacular` annotations on every view. CI regenerates `openapi.yaml` and fails if it differs from the committed file, so a contract change is always a visible diff.
- **Caching:** product, listing, navigation and content responses are cached in Redis for a few minutes and sent with `Cache-Control` so the CDN can hold them. Saving a product in the admin clears its keys. Bag, checkout, account and admin responses are never cached.

## 9. Payments

The gateway is not chosen yet, so the code depends on an interface and each gateway is one adapter.

```python
# payments/providers/base.py
class PaymentProvider(Protocol):
    code: str                                                # "stripe", "paypal", "cod" …
    def create(self, order: Order, return_url: str) -> PaymentStart: ...
    def parse_webhook(self, request) -> WebhookResult: ...   # verifies the signature first
    def refund(self, payment: Payment, amount: int) -> RefundResult: ...
```

**The flow**

1. The browser calls `POST /checkout/complete` with a payment method and an idempotency key.
2. `place_order` creates the order as `pending` and asks the provider to start a payment. The response tells the browser what to do next: show the gateway's card fields, redirect, or nothing (cash on delivery).
3. The customer pays on the gateway's own fields or page. Card details never reach this server.
4. The gateway calls `POST /webhooks/{provider}`. The view verifies the signature, stores a `WebhookEvent` (ignoring one it has already seen), and runs the `pay` transition or marks the payment failed.
5. Meanwhile the browser's return page polls `GET /orders/{id}/status` until the order is no longer pending.

**Rules**

- An order becomes paid only in step 4.
- The webhook view answers `200` quickly and does slow work (email, stock) in a Celery task.
- The amount in the webhook must equal the order's total, or the order is flagged for review instead of marked paid.
- A refund is created as `pending`, sent to the gateway by a task, and marked `succeeded` only on the gateway's confirmation.
- A daily job compares yesterday's payments with the gateway's report and alerts on any difference.
- **Do this first:** spend half a day taking one test payment and one refund with the gateway's own sample code before writing the adapter.

## 10. Background jobs and email

| Job | Trigger | Queue |
|---|---|---|
| Order confirmation, shipping, refund, cancellation emails | Order transitions | `email` |
| Password reset and email verification | Account actions | `email` |
| Back-in-stock emails | Stock rising from zero | `email` |
| Process a webhook's side effects | Webhook received | `payments` |
| Send a refund to the gateway | Refund created | `payments` |
| Release unpaid reservations | Every 5 minutes | `default` |
| Mark old bags abandoned; delete expired sessions | Nightly | `default` |
| Recalculate product rating averages | Review published | `default` |
| Build a CSV export and email it | Staff request | `exports` |
| Reconcile payments with the gateway | Daily | `payments` |

- Tasks take ids, not objects, and are safe to run twice.
- A task is queued with `transaction.on_commit`, so it never runs before the data it needs is saved.
- Emails are HTML with a plain-text copy, one template per message, with the same colours and type as the storefront. Each has a test that renders it.

## 11. Images

- Staff upload from the admin straight to object storage using a short-lived signed URL from `POST /admin/products/{id}/media`. The app server never handles the file.
- A confirm call records the image; the server reads its real size and type and rejects anything that isn't an image or is over 10 MB.
- The API returns a base URL plus `width` and `height`. The CDN's image service resizes and converts on request, which is what the storefront's `srcset` expects.
- Deleting an image row leaves the file for 30 days, in case an order snapshot or cache still points at it.

## 12. Listing, filters and search

`GET /products` carries most of the storefront's traffic. Build it as a selector with these parts:

- **Filters:** department, category, size, colour, price range, on sale, in stock. Size, colour and stock are variant fields, so filter with `Exists` subqueries rather than joins that duplicate products.
- **Facets:** for each filter group, count the products that match all the *other* active filters. That is one grouped query per group; cache the result with the listing.
- **Sort:** featured (a manual `position`, then newest), newest, price low to high, price high to low, top rated. A product's listing price is its lowest active variant price, kept on the product as `min_price_amount` and updated whenever a variant is saved.
- **Search:** PostgreSQL full-text search over name, category, colour names and description, with a `SearchVectorField` and GIN index, plus trigram matching for typos. Suggestions (`/search/suggest`) return the top four. Move to a search service only if this stops being good enough.
- **Paging:** cursor-based, 24 per page.

## 13. The staff API and Django's admin

- The staff API (`/api/v1/admin/…`) is specified in [the admin plan](../docs/ADMIN_IMPLEMENTATION_PLAN.md#7-data-and-api) and listed in full in [`API_ENDPOINTS.md`](API_ENDPOINTS.md#staff-api). It calls the same services as the public API.
- Every staff write goes through a mixin that records an `AuditLog` row with the before and after values.
- **Django's own admin** is registered for every model from phase 1, with list filters, search and read-only fields for anything a service should own (order statuses, stock, totals). It lives at a non-default URL, is limited to superusers, and needs the same two-step sign-in.
- Stock and order status are **read-only** in Django's admin. Changing them there would skip the services and the audit trail; use the staff API or a management command.

## 14. Phases

Effort is in working days for one developer who knows Django, and is a planning estimate, not a commitment. Payments (phase 5) varies most, because it depends on the gateway.

| # | Phase | Days | Ends with |
|---|---|---|---|
| 0 | Set up | 2–3 | A deployed project with CI, Postgres, Redis and a health check |
| 1 | Accounts and catalogue | 6–8 | Products browsable through the API and Django's admin; seed data loaded |
| 2 | Listing, search and content | 5–6 | **Milestone A: the storefront browses on real data** |
| 3 | Bag and promotions | 5–6 | Bag with totals, promo codes, merge on sign-in |
| 4 | Checkout and orders | 6–8 | An order placed with stock reserved |
| 5 | Payments | 6–10 | **Milestone B: a paid test order, confirmed by webhook** |
| 6 | Customer accounts | 4–5 | Orders, addresses, wishlist, reviews |
| 7 | Staff API | 8–10 | Everything the admin front end needs |
| 8 | Hardening and launch | 5–6 | Live |
| | **Total** | **47–62** | Roughly two and a half to three months for one person |

Phases 0 to 2 let the storefront swap its mock adapter for the real one on browsing pages. Phase 7 can run alongside phases 5 and 6 if there is a second developer.

### Phase 0 — Set up

- [ ] Project with split settings, the custom `User` model, `core` app, Docker Compose for local services.
- [ ] CI on every pull request: ruff, mypy, tests, migration check (`makemigrations --check`), schema check.
- [ ] Staging deploy from the main branch; `/healthz` checks the database and Redis.
- [ ] Sentry, structured logs, CORS, CSRF and cookie settings for the real domains.

**Done when:** staging answers `/healthz`, and a failing test blocks a merge.

### Phase 1 — Accounts and catalogue

- [ ] `accounts`: register, sign in, sign out, CSRF endpoint, password reset, email verification.
- [ ] `catalog` and `inventory` models, Django admin for each, the `seed` command.
- [ ] `GET /products/{slug}` with variants, stock, images and derived badges.
- [ ] OpenAPI schema published; the storefront generates types from it.

**Done when:** all 25 mockup products can be edited in Django's admin and fetched by slug.

### Phase 2 — Listing, search and content

- [ ] `GET /products` with every filter, facets, sorts and cursor paging.
- [ ] Search and suggestions; related products; reviews (read-only for now).
- [ ] `content`: navigation, announcement bar, home sections, pages.
- [ ] Caching and cache clearing on save.

**Milestone A — done when:** the storefront's home, listing and product pages run against staging with the mock adapter switched off.

### Phase 3 — Bag and promotions

- [ ] `cart` models, the cookie, add, update and remove lines, notes.
- [ ] `calculate_totals` with tests ported from the mockup's arithmetic.
- [ ] `promotions`: validate and apply a code; every refusal has its own error code.
- [ ] Shipping methods and the free-shipping threshold; tax calculation.
- [ ] Merge the guest bag on sign-in.

**Done when:** the storefront's bag drawer and bag page work against staging, totals included.

### Phase 4 — Checkout and orders

- [ ] Contact, address and shipping-method endpoints with validation.
- [ ] `place_order` with stock reservation, idempotency and the order snapshot.
- [ ] `orders/transitions.py` with every action and its tests.
- [ ] Order status endpoint for guests; confirmation email.
- [ ] Cash on delivery as the first, simplest payment provider, to prove the flow end to end.

**Done when:** an order placed twice with the same key creates one order, and placing an order for the last unit makes the next attempt fail with `out_of_stock`.

### Phase 5 — Payments

- [ ] The provider interface and the first real gateway adapter, in test mode.
- [ ] Webhook endpoint: signature check, de-duplication, `pay` and failure handling.
- [ ] Refunds through the gateway; the release-reservations job; daily reconciliation.
- [ ] Failure paths: declined card, abandoned redirect, webhook arriving before the browser returns, webhook arriving twice.

**Milestone B — done when:** a test-mode payment on staging turns an order paid by webhook alone, with the browser closed straight after paying.

### Phase 6 — Customer accounts

- [ ] Profile, password change, addresses, order history and detail.
- [ ] Wishlist with merge on sign-in.
- [ ] Writing a review (verified buyers only), helpful votes, moderation in Django's admin.
- [ ] Back-in-stock requests; newsletter; contact form; account export and deletion.

**Done when:** every account screen in the storefront works against staging.

### Phase 7 — Staff API

- [ ] Staff sign-in with two steps; `GET /admin/me` with permissions; groups and permissions seeded.
- [ ] Orders: list with tab counts, detail with `allowed_actions`, actions, bulk action, notes.
- [ ] Products: list, create, edit with conflict detection, media upload, variants and stock adjustment.
- [ ] Customers, discounts, content draft and publish, settings, staff management.
- [ ] Dashboard queries; exports; audit log.

**Done when:** the admin front end's five roles each pass their permission tests, and no admin list endpoint runs more than a fixed, small number of queries.

### Phase 8 — Hardening and launch

- [ ] Load test the listing, product and bag endpoints at several times the expected peak.
- [ ] Security review: permissions per endpoint, throttles, headers, dependency audit.
- [ ] Backups with a tested restore; migration run-book; rollback plan.
- [ ] Live gateway keys; one real order placed and refunded.

**Done when:** the launch checklist in section 18 is complete.

## 15. Testing

| Layer | What it proves |
|---|---|
| Model tests | Constraints hold: unique variant, stock never negative, one default address |
| Service tests | The rules: totals, every promo refusal, stock reservation, idempotent order, every transition allowed and refused |
| API tests | Status codes, shapes, permissions per role, throttles, query counts |
| Concurrency tests | Two orders for the last unit: exactly one succeeds. Two staff shipping the same order: one gets `409`. |
| Webhook tests | Bad signature refused; repeated event ignored; wrong amount flagged |
| Flow tests | Browse → bag → checkout → pay → ship → return → refund, in one test |
| Contract | The committed OpenAPI file matches the code; the front ends' end-to-end suites run against staging |

Aim for every service function and every permission rule to have a test. Line coverage is a by-product, not the goal.

## 16. Deployment and operations

- **Shape:** a web process (gunicorn), a Celery worker, a Celery beat process, PostgreSQL, Redis, object storage, a CDN in front of images and cacheable API responses.
- **Domains:** `api.example.com` for this project, on the same registrable domain as `www` and `admin`.
- **Migrations** run as a release step before new code takes traffic. Write them to be safe while the old code is still running: add a column as nullable, backfill, then tighten in a later release.
- **Backups:** daily database snapshots plus point-in-time recovery, kept 30 days. Restore one before launch to prove it works.
- **Watch:** error rate, response times for listing and bag, queue length, failed tasks, webhook failures, payment reconciliation differences.
- **Logs** never contain passwords, session ids, full addresses or anything from a card.

## 17. Risks

| Risk | Likelihood | What to do |
|---|---|---|
| Building commerce from scratch takes longer than planned | High | Keep the launch scope in section 2's note: one currency, one warehouse, one language, simple promotions. Use Django's admin instead of waiting for custom screens. |
| Overselling the last unit | Medium | Row locks and the reservation step; concurrency tests |
| An order paid at the gateway but not marked paid here | Medium | Webhook retries, de-duplication, daily reconciliation, an alert on any mismatch |
| Totals differ between bag, checkout and order | Medium | One `calculate_totals` function, called everywhere, with the mockup's cases as tests |
| The gateway choice changes late | Medium | The provider interface; cash on delivery proves the flow first |
| Tax is more complicated than a rate table | Medium | `tax.calculate()` is one function; swap in a tax service behind it |
| Listing gets slow as the catalogue grows | Low at 25 products, rising | Indexes, `Exists` filters, cached facets, query-count tests |
| The API drifts from what the front ends expect | Medium | Generated types; schema diff in CI |
| Later needs: several currencies, warehouses, languages | Low for launch | Money already carries a currency code; stock is already per variant in its own table; text fields are the only part that would need translating |

## 18. Launch checklist

- [ ] `DEBUG` off; secret key and all credentials from the environment; no secrets in the repository.
- [ ] HTTPS only; HSTS on; cookies `Secure`, `HttpOnly`, `SameSite=Lax`.
- [ ] CORS and CSRF trusted origins list only the real front-end addresses.
- [ ] Every staff account has two-step sign-in; Django's admin is at a non-default URL.
- [ ] Throttles are on for sign-in, password reset, promo codes and checkout.
- [ ] Webhook signatures are verified with the live secret.
- [ ] One live order placed, paid, shipped, returned and refunded.
- [ ] Emails send from the real domain with SPF, DKIM and DMARC set.
- [ ] Backups restored once; error tracking and uptime checks live.
- [ ] The seed command cannot run in production.
- [ ] Privacy policy matches what is stored; account export and deletion work.
