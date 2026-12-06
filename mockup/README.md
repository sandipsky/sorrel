# Sorrel — clothing store mockup

A complete, clickable design for a clothing store, built in plain HTML, CSS and a little JavaScript. It stands in for a Figma file: every screen, every state and every component is here to copy from when you build the React app.

"Sorrel" is a placeholder brand. Rename it, recolour it, replace the photos — the structure is the deliverable.

## Open it

Double-click `index.html`. There is no build step and nothing to install.

Two things need an internet connection: the fonts (Google Fonts) and the photographs (Unsplash). Without it the layout still works, with fallback fonts and empty image boxes.

If you prefer a local server (nicer URLs, and "copy to clipboard" on the design system page works):

```bash
python3 -m http.server 8000     # then open http://localhost:8000
```

## Where to start

| Start here | Why |
|---|---|
| [`design-system.html`](design-system.html) | Colours, type, spacing, icons and every component with its states. Also links to every screen. |
| [`css-guide.html`](css-guide.html) | How the CSS is written: files, tokens, naming, breakpoints, and a review checklist. |
| [`index.html`](index.html) | The storefront. Click through to buy something — the whole flow works. |
| [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md) | What the real product must do. |
| [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md) | How to build it in React, in order. |

## Screens

| Screen | File | Notes |
|---|---|---|
| Home | `index.html` | Hero, press strip, trending, best selling, collection banner, reviews, promo tiles, why choose us |
| Shop (product listing) | `shop.html` | Filters, sort, grid density, load more. Try `?gender=women`, `?category=Knitwear`, `?sale=1`, `?q=wool` |
| Product detail | `product.html?id=waxed-field-jacket` | Any product id from `assets/js/data.js` works |
| Bag drawer | any page, bag icon | Or append `?open=cart` |
| Bag page | `cart.html` | Edit lines, promo code, totals |
| Checkout | `checkout.html` | One page, three steps: details → shipping → payment |
| Payment hand-off | `payment.html` | Bank verification, processing, redirect and declined states (switcher at the bottom of the page) |
| Order confirmed | `order-confirmation.html` | Receipt, tracker, create-account offer |
| Sign in / create account | `login.html` | Two tabs, social buttons, guest route |
| Reset password | `forgot-password.html` | Request + sent states |
| Account | `account.html` | Overview, orders, addresses, profile (`#orders`, `#addresses`, `#profile`) |
| Wishlist | `wishlist.html` | |
| Our story | `about.html` | Brand, materials, repairs, stores |
| Help & contact | `help.html` | FAQ, contact channels, form |
| Not found | `404.html` | |
| Design system | `design-system.html` | |

## Admin panel

A second mockup, for the people who run the shop. Open [`admin/index.html`](admin/index.html). It shares the storefront's tokens, components and product catalogue, with denser spacing and its own stylesheet.

| Screen | File | Notes |
|---|---|---|
| Sign in | `admin/login.html` | Staff sign-in with a two-step code |
| Dashboard | `admin/index.html` | Sales tiles, daily sales chart, recent orders, to-do list, low stock, top products |
| Orders | `admin/orders.html` | Status tabs, search, select rows for bulk actions |
| Order detail | `admin/order.html?id=48231` | Status card with the payment and fulfilment tracks and only the actions the current state allows (mark as paid, ship, deliver, receive return, refund, cancel); items, payment, timeline, customer |
| Products | `admin/products.html` | Status and stock tabs, search, bulk actions |
| Product editor | `admin/product.html?id=waxed-field-jacket` | Details, media, pricing with live margin, variants, search listing |
| Customers | `admin/customers.html` | Segments and search |
| Discounts | `admin/discounts.html` | Code list and the create-discount dialog |
| Content | `admin/content.html` | Home page sections on/off and order, hero editor with live preview, announcement bar, navigation |
| Settings | `admin/settings.html` | General, shipping, payments, taxes, staff |

The admin has its own three reference documents, matching the storefront's:

| Document | File | What it is |
|---|---|---|
| Admin design system | [`admin/design-system.html`](admin/design-system.html) | Every admin component, live, with class names. The component library to build screens from. |
| Admin CSS guide | [`admin/css-guide.html`](admin/css-guide.html) | How admin CSS is written: the `.adm` prefix, density overrides, tables, status colour, checklist |
| Admin implementation plan | [`docs/ADMIN_IMPLEMENTATION_PLAN.md`](docs/ADMIN_IMPLEMENTATION_PLAN.md) | Stack, routes, components, API, order states, roles, phases |

Orders, customers and discounts are sample data in `admin/assets/admin.js`. Buttons confirm with a message and a reload resets everything, with one exception: order status changes are kept in the browser (`localStorage`, key `sorrel.admin.orders.v1`) so they carry between the orders list and the order page. "Reset" on an order's Status card puts it back.

Order status rules live in one place, `A.actions` in `admin/assets/admin.js`. An order has two statuses that move separately:

- Payment: pending → paid → refunded (or pending → failed)
- Fulfilment: unfulfilled → shipped → delivered → returned (or unfulfilled → cancelled)

| Action | Allowed when | Result |
|---|---|---|
| Mark as paid | payment pending, unfulfilled | paid |
| Mark as shipped | paid and unfulfilled | shipped |
| Mark as delivered | shipped | delivered |
| Receive return | delivered | returned |
| Refund | paid, and not in transit | refunded (an unfulfilled order is also cancelled) |
| Cancel order | unfulfilled, payment pending or paid | cancelled (a paid order is also refunded) |

## Backend

The backend will be Python and Django. There is no backend code in this repository yet, only the two documents it will be built from:

| Document | File | What it is |
|---|---|---|
| Backend implementation guide | [`backend/IMPLEMENTATION_GUIDE.md`](backend/IMPLEMENTATION_GUIDE.md) | Stack, Django apps, data model, the rules for money, stock and orders, sign-in and security, payments, phases |
| API endpoints | [`backend/API_ENDPOINTS.md`](backend/API_ENDPOINTS.md) | Every storefront, staff and webhook endpoint, with conventions, error codes and examples |

## Things to try (mockup helpers)

The mockup keeps a bag and wishlist in your browser's `localStorage`, so the flow carries across pages. It starts with two items in the bag so no screen is ever empty.

| To see… | Do this |
|---|---|
| The starting state again | Add `?reset=1` to any URL |
| The bag drawer on load | Add `?open=cart` (also `?open=search`, `?open=mobile-nav`) |
| A discount applied | Enter `WELCOME10` in the bag or checkout |
| Free shipping unlocked | Get the bag over $150 |
| A successful card payment | At checkout click "Mockup: fill test card", then pay. The code screen accepts any 6 digits |
| A declined card | Use any card number ending `0002` |
| Each payment screen directly | `payment.html?state=verify` · `processing` · `redirect` · `declined` (add `&hold=1` to stop it auto-advancing) |
| Cash on delivery | Pick it at the payment step — skips the gateway, adds a $3 fee |
| A sign-in error | Type `wrong` as the password |
| An empty bag / wishlist | Remove everything |
| A sold-out product | `product.html?id=rib-tank-set` |
| A sale product | `product.html?id=harbour-bomber` |
| Mobile layouts | Narrow the window below 720px, or use your browser's device toolbar |

## How it's organised

```
├── index.html, shop.html, product.html …   one file per screen
├── design-system.html                      the component reference
├── css-guide.html                          how the CSS is written
├── assets/
│   ├── css/
│   │   ├── tokens.css        every colour, size, timing — the single source of truth
│   │   ├── base.css          reset, typography, layout primitives, utilities
│   │   ├── components.css    one block per reusable component
│   │   ├── layout.css        header, search, bag drawer, footer
│   │   └── pages/            styles that belong to one screen only
│   ├── js/
│   │   ├── icons.js          the SVG icon sprite
│   │   ├── data.js           mock catalogue (25 products) + shop settings
│   │   ├── layout.js         shared templates: header, footer, product card, line item, totals
│   │   ├── app.js            bag + wishlist stores, overlays, toasts, form validation
│   │   └── pages/            behaviour that belongs to one screen only
│   └── img/favicon.svg
├── admin/                                  the back-office mockup
│   ├── index.html, orders.html, product.html …
│   ├── design-system.html, css-guide.html  admin component library and CSS guide
│   └── assets/admin.css, admin.js          admin-only styles, shell and sample data
├── backend/                                Django backend: plans only, no code yet
│   ├── IMPLEMENTATION_GUIDE.md             stack, apps, data model, rules, payments, phases
│   └── API_ENDPOINTS.md                    every storefront, staff and webhook endpoint
└── docs/
    ├── REQUIREMENTS.md
    ├── IMPLEMENTATION_PLAN.md
    └── ADMIN_IMPLEMENTATION_PLAN.md
```

Conventions worth knowing before you read the code:

- **Tokens first.** Nothing in the CSS hard-codes a colour or a spacing value that exists in `tokens.css`. Change a token and the whole site follows, including the design system page.
- **Class names are BEM-ish**: `.product-card`, `.product-card__media`, `.product-card--compact`, plus state classes like `.is-open`, `.is-invalid`.
- **Behaviour hangs off `data-` attributes**, not class names: `data-open="cart-drawer"`, `data-quick-add="product-id"`, `data-tab="…"`. Each maps to one event handler in `app.js`, and to one prop or callback in React.
- **`layout.js` templates are your React components in disguise.** `S.tpl.productCard(product)` returns the exact markup `<ProductCard>` should render.

## What is placeholder

Replace all of these before launch:

- **Brand** — the name "Sorrel", the wordmark, addresses, phone numbers and all copy.
- **Photography** — hot-linked from Unsplash's CDN. Fine for a mockup; for production, shoot or license your own and host it yourself. Several product names don't precisely match their stand-in photo.
- **Payment marks** — plain text labels ("VISA", "PAYPAL"). Use each scheme's official artwork under its brand guidelines.
- **Payment and wallet providers** — "Wallet provider A/B" are stand-ins for whichever gateways serve your market.
- **Prices, tax and shipping** — USD, a flat 8% tax and flat-rate shipping are illustrative.
- **Links to `#`** — Journal articles, careers, legal pages and social profiles aren't designed.

## Credits

- Typefaces: [Fraunces](https://fonts.google.com/specimen/Fraunces) and [Source Sans 3](https://fonts.google.com/specimen/Source+Sans+3) (the current name of Source Sans Pro), both SIL Open Font License.
- Photographs: [Unsplash](https://unsplash.com/license) contributors, used as placeholders.
- Icons: drawn for this project in the style of [Lucide](https://lucide.dev) (ISC licence) so the React build can use `lucide-react` directly.
