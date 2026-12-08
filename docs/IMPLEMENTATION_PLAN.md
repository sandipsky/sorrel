# Implementation plan — from mockup to React

**Status:** Draft 1.0 · December 2026
**Read first:** [`REQUIREMENTS.md`](REQUIREMENTS.md) for what to build; `design-system.html` for what it looks like.

This plan turns the HTML mockup into a production React storefront. It is ordered so that something real is on screen from the first week, and so that the riskiest parts — the backend and the payment gateway — are de-risked early without blocking interface work.

## Contents

1. [The approach in brief](#1-the-approach-in-brief)
2. [Stack](#2-stack)
3. [How the mockup maps to React](#3-how-the-mockup-maps-to-react)
4. [Project structure](#4-project-structure)
5. [Component inventory](#5-component-inventory)
6. [State and data](#6-state-and-data)
7. [Phases](#7-phases)
8. [Testing](#8-testing)
9. [Definition of done](#9-definition-of-done)
10. [Risks](#10-risks)
11. [Launch checklist](#11-launch-checklist)
12. [Appendix: icon names](#12-appendix-icon-names)

---

## 1. The approach in brief

1. **Keep the CSS.** It is already written, token-driven and checked at three breakpoints. Port it as it is; don't re-express it in a utility framework.
2. **Build bottom-up, then one slice top-down.** Tokens → primitives → components, then a thin end-to-end purchase on mock data before polishing any single page.
3. **Put a seam in front of the backend.** Components call hooks; only each feature's `*.api.ts` file talks HTTP, through one Axios instance. The contract is [`API_ENDPOINTS.md`](API_ENDPOINTS.md), and `mock-server/` already implements it with data seeded from the mockup, so the real backend replaces it by changing one URL, without changing a component.
4. **Put the same seam in front of payments.** One `PaymentProvider` interface, one adapter per gateway.
5. **Let the mockup be the test.** Every React page is compared, by screenshot, against the mockup page it came from.

## 2. Stack

| Concern | Recommendation | Why | Alternative |
|---|---|---|---|
| App | **React** with **Vite** and **TypeScript** in strict mode — a client-rendered single-page app | Fast builds, no server to run, and the output is static files that any host or CDN can serve | — |
| Routing | **TanStack Router**, file-based, with its Vite plugin | Routes, params and search params are fully typed; search params are validated with Zod, which suits a listing page whose whole state lives in the URL; loaders work hand in hand with TanStack Query |
| Styling | **The existing CSS**, rewritten as nested SCSS, one `.scss` file per component. Class names drop the mockup's BEM (see [4.3](#43-conventions)) | Zero visual drift from the mockup: every rule ports across one for one, only the selectors change. Names stay unique, so styles don't collide | CSS Modules, if you later want hard scoping. Not Tailwind — it would mean rewriting finished work. |
| Accessible behaviour | **Radix Primitives** for Dialog (drawer, modal) and Tabs; native elements for everything else | Focus trapping, scroll locking and focus return are easy to get subtly wrong. The rest of the mockup already uses native `<details>`, radios and checkboxes, which are accessible as they are. | React Aria Components |
| Server data | **TanStack Query** for everything that comes from the API — products, listings, bag, wishlist, account | Caching, retries, background refresh and optimistic updates without hand-rolled state |
| HTTP | **Axios** — one configured instance in `lib/apiClient.ts` | One place for the base URL, cookies (`withCredentials`), the CSRF header, timeouts and turning every API error into one shape |
| Page metadata | React 19's built-in `<title>`, `<meta>` and `<link>` — rendered inside any component, hoisted to `<head>` automatically | Per-page titles, descriptions and canonical URLs with no extra library | `react-helmet-async` on older React |
| Client state | **Zustand**, small stores only: open overlay, toasts, guest wishlist (with the `persist` middleware) | Server data stays in TanStack Query; Zustand holds only what the server doesn't know |
| Forms | **React Hook Form** + **Zod** (through `@hookform/resolvers`) | Validation on blur, focus on first error and preserved input (CHK-06, CHK-07) come almost free; the same schemas type the form, the search params and the API responses |
| Mock API | **`mock-server/`**, a dependency-free Node server in this repository that implements [`API_ENDPOINTS.md`](API_ENDPOINTS.md) | Same paths, JSON, cookies and CSRF rules as the Django API, so switching is a change of base URL. Seeded from the mockup; serves development and end-to-end tests | MSW, for tests that must run without a server |
| Tests | **Vitest** + Testing Library for units and components; **Playwright** for end-to-end, visual comparison and accessibility scans | One tool covers the three checks that matter most for a shop | Cypress |
| Icons | Port the mockup's sprite as an `<Icon>` component | 65 icons, no dependency, pixel-identical | `lucide-react` — see the [appendix](#12-appendix-icon-names) |
| Quality | ESLint, Prettier, `tsc --noEmit` and tests in CI on every pull request | | |

Use the current stable release of each; nothing here depends on a specific version.

> **What a client-rendered app means for search and sharing.** The HTML the server sends is an empty shell; content appears after JavaScript runs. Google runs JavaScript, so pages do get indexed, usually a little later. Link previews on WhatsApp, Facebook, X and Slack do **not** run JavaScript, so a shared product link shows no image or title unless you add a pre-render step. Phase 8 covers this: either pre-render product and category pages to static HTML at build time, or use the host's pre-rendering for crawlers. Decide which before phase 8; nothing earlier depends on it.

Not decided here, because they depend on choices in [REQUIREMENTS §13](REQUIREMENTS.md#13-decisions-needed): the commerce backend, the payment gateway, the email service, hosting. The plan works with any of them.

## 3. How the mockup maps to React

### 3.1 The rules

| In the mockup | In React |
|---|---|
| `assets/css/tokens.css`, `base.css` | Converted to SCSS as `src/styles/_tokens.scss` and `_base.scss`, and loaded once by `src/index.scss` |
| A block in `components.css` or `layout.css` (e.g. everything starting `.btn`) | `components/ui/Button/Button.scss`, imported by `Button.tsx` |
| A BEM element class (`.header__inner`) | `header-inner`, written `&-inner` inside `.header { }` |
| A modifier class (`.btn--secondary`, `.btn--lg`) | A prop (`variant="secondary"`, `size="lg"`) that adds a second class: `btn secondary`, written `&.secondary` |
| A state class (`.is-loading`, `.is-invalid`, `.is-open`) | A prop or internal state that toggles the same class |
| A template in `layout.js` (`S.tpl.productCard`) | A component (`<ProductCard>`) rendering the same markup |
| A `data-` hook (`data-open="cart-drawer"`, `data-quick-add`) | An event handler or a store action |
| A page stylesheet in `css/pages/` | `.scss` files next to that page's section components, in `features/<area>/components/` |
| `window.SORREL` helpers | Hooks and utilities — see below |

| Mockup helper | Becomes |
|---|---|
| `S.cart.*` | `useCart()` — a query plus `add`, `update`, `remove`, `applyPromo` mutations |
| `S.wish.*` | `useWishlist()` |
| `S.toast(html)` | `toast({ message, action? })` from the UI store |
| `S.open(id)` / `S.close()` | Each `<Drawer>` / `<Modal>` controlled by its own `open` prop; the bag drawer through `useUI().openCart()` |
| `S.validate(form)` | A Zod schema passed to React Hook Form |
| `S.pick('best', 4)`, `data-products="…"` | `useProducts({ sort: 'best', limit: 4 })` from `@/features/catalog`, feeding a `<ProductRail>` |
| `S.money(n)` | `formatMoney(money, locale)` built on `Intl.NumberFormat` |
| `S.icon('heart')` | `<Icon name="heart" />` |

### 3.2 Converting a page, step by step

1. Open the mockup page and its `css/pages/*.css` file.
2. Paste the page's `<main>` into a component. Fix the JSX: `class` → `className`, `for` → `htmlFor`, close void tags, turn `style="…"` strings into objects.
3. Replace repeated blocks with the components from section 5. Replace `<svg class="icon"><use href="#i-x"/></svg>` with `<Icon name="x" />`.
4. Replace hard-coded content with props and data.
5. Replace each `data-` hook with a handler. The matching logic is in `assets/js/app.js` or `assets/js/pages/<page>.js` — read it for the behaviour, don't port it line by line.
6. Compare with the mockup at 390, 900 and 1440 pixels wide.

## 4. Project structure

The storefront is `store-front/`, created from the team's React starter. This section keeps the starter's conventions and shows where each part of the plan goes within them. During development the app talks to `mock-server/`, which sits beside it in the repository. Every file, folder by folder — each route, component, feature and test — is listed in [`STOREFRONT_STRUCTURE.md`](STOREFRONT_STRUCTURE.md).

```
sorrel/
├── docs/            requirements, this plan, API endpoints, the backend and admin plans
├── mockup/          the HTML mockup: the visual reference for every page and every screenshot test
├── mock-server/     stand-in for the Django API; implements API_ENDPOINTS.md at http://localhost:4000/api/v1
└── store-front/     the React storefront
```

### 4.1 Inside `store-front/`

```
store-front/
├── index.html                    Vite entry: fonts, favicon, <div id="root">
├── vite.config.ts                TanStack Router plugin (before react()), React Compiler, the @/ → src/ alias
├── .env.example                  VITE_APP_ENV · VITE_API_BASE_URL · VITE_API_TIMEOUT; copy it to .env
├── public/                       served as they are: favicon, robots.txt
└── src/
    ├── main.tsx                  renders <AppProviders /> and imports index.scss; nothing else
    ├── index.scss                the global stylesheet: loads styles/_tokens.scss and styles/_base.scss
    ├── routeTree.gen.ts          generated by the router plugin; never edited by hand
    │
    ├── config/env.ts             validates the VITE_ variables with Zod at start-up; exports `config`
    ├── constants/                httpStatus.ts · httpErrorMessages.ts · index.ts
    ├── types/                    the shared data model from REQUIREMENTS §8, and the API's envelope
    │   ├── apiResponse.types.ts          cursor page { results, nextCursor, total } · error { code, message, fields? }
    │   └── money.types.ts · product.types.ts · cart.types.ts · order.types.ts · customer.types.ts
    │
    ├── lib/                      shared infrastructure, exported through index.ts
    │   ├── apiClient.ts                  the single Axios instance: base URL, cookies, CSRF header, error messages
    │   ├── queryClient.ts                the QueryClient and its defaults
    │   ├── router.ts                     createRouter with { queryClient } as context; registers the router's types
    │   ├── format.ts                     formatMoney, formatDateRange, plurals
    │   └── analytics.ts                  one track() function; events from REQUIREMENTS §11
    ├── hooks/                    generic hooks: useDebouncedValue, useMediaQuery, useLocalStorage
    ├── providers/AppProviders.tsx    QueryClientProvider + RouterProvider
    ├── stores/                   app-wide Zustand stores
    │   └── ui.store.ts · consent.store.ts   which overlay is open and the toast queue · cookie consent
    ├── styles/
    │   └── _tokens.scss · _base.scss     from mockup/assets/css, converted to SCSS
    │
    ├── routes/                   one file per URL; see 4.2
    │
    ├── components/               used on more than one page; one folder per component
    │   ├── ui/                           primitives with no knowledge of commerce: Button, Field, Drawer … (§5.1–5.5)
    │   │   ├── Button/                   Button.tsx · Button.scss · Button.test.tsx · index.ts
    │   │   └── index.ts                  barrel
    │   ├── commerce/                     ProductCard, ProductRail, LineItem, Totals … (§5.6)
    │   └── layout/                       Header, Footer, CartDrawer, MinimalHeader … (§5.7)
    │
    └── features/                 one folder per area: its API calls, queries, schemas, stores and page sections
        ├── home/ · catalog/ · product/ · cart/ · wishlist/ · checkout/ · account/ · auth/ · content/ · design-system/
        │
        └── cart/                         every feature has the same shape:
            ├── components/               the page and the sections used once: CartPage, CartLine, GiftAndNote … each with its .scss
            ├── cart.api.ts               plain async functions, one per endpoint; the only file that knows the URLs
            ├── cart.query.ts             query keys, queryOptions() factories, useCart() and its mutations
            ├── cart.schemas.ts           Zod: form values, search params, response parsing
            ├── cart.types.ts             types only this feature uses: request bodies, view models
            └── index.ts                  barrel: the only path other folders import from
```

A few features add files of their own:

| Feature | Adds |
|---|---|
| `catalog/` | Listing and search. `catalog.schemas.ts` holds `listingSearchSchema`, the search params shared by every listing URL |
| `wishlist/` | `wishlist.store.ts`: the guest wishlist, a Zustand store with `persist` |
| `auth/` | No store. `auth.query.ts` exports `customerQuery()` and `useCustomer()` on `GET /me`, and the sign-in, register and password mutations |
| `checkout/` | `payments/`: `payment.types.ts` (the `PaymentProvider` interface, §6.3) and one file per method: `card.ts`, `paypal.ts`, `wallet.ts`, `cod.ts` |
| `content/` | About, help, contact, and the not-found screen used by `__root.tsx` |
| `design-system/` | The `/design-system` page, showing every component in `components/` in every state |

### 4.2 Routes

```
routes/
├── __root.tsx                          router context { queryClient }; toaster; error and not-found screens  ← 404.html
├── _shop.tsx                           layout: announcement bar, header, <Outlet />, footer, bag drawer, search
├── _shop/
│   ├── index.tsx                       /                                ← index.html
│   ├── shop/index.tsx                  /shop                            ← shop.html
│   ├── shop/$department/index.tsx      /shop/$department                ← shop.html?gender=women
│   ├── shop/$department/$category.tsx  /shop/$department/$category      ← shop.html?gender=…&category=…
│   ├── shop/sale.tsx                   /shop/sale                       ← shop.html?sale=1
│   ├── search.tsx                      /search?q=                       ← shop.html?q=wool
│   ├── products/$slug.tsx              /products/$slug?color=           ← product.html
│   ├── cart.tsx                        /cart                            ← cart.html
│   ├── wishlist.tsx                    /wishlist                        ← wishlist.html
│   ├── about.tsx · help.tsx            /about, /help                    ← about.html, help.html
│   ├── legal/$page.tsx                 /legal/$page                     (new screen: REQUIREMENTS §14)
│   ├── account.tsx                     layout: account navigation; sends signed-out visitors to /login
│   └── account/
│       ├── index.tsx                   /account                         ← account.html
│       ├── orders/index.tsx            /account/orders
│       ├── orders/$orderNumber.tsx     /account/orders/$orderNumber     (new screen: REQUIREMENTS §14)
│       └── addresses.tsx · profile.tsx /account/addresses, /account/profile
├── _checkout.tsx                       layout: minimal header and footer, no navigation
├── _checkout/
│   ├── checkout/index.tsx              /checkout                        ← checkout.html
│   ├── checkout/payment.tsx            /checkout/payment?order=&token=  ← payment.html (processing / declined)
│   └── order/$orderNumber/confirmed.tsx   /order/$orderNumber/confirmed?token= ← order-confirmation.html
├── _auth.tsx                           layout: split sign-in frame
├── _auth/
│   ├── login.tsx                       /login?redirect=                 ← login.html
│   ├── forgot-password.tsx             /forgot-password                 ← forgot-password.html
│   ├── reset-password.tsx              /reset-password?token=           (new screen: REQUIREMENTS §14)
│   └── verify-email.tsx                /verify-email?token=             (new screen; see STOREFRONT_STRUCTURE §9)
└── design-system.tsx                   /design-system, development only ← design-system.html
```

How to read it, as in the starter:

- A name starting with `_` is a layout route: it wraps its children but adds nothing to the URL.
- A file next to a folder of the same name (`account.tsx` beside `account/`) is that folder's layout. `index.tsx` is the folder's own URL.
- `$slug` and `$orderNumber` are path parameters. Orders are addressed by their number (`SR-48231`), as in the API.
- A fixed segment beats a parameter, so `/shop/sale` reaches `shop/sale.tsx`, not `shop/$department/`.

The URLs are the ones in [REQUIREMENTS §4](REQUIREMENTS.md#4-sitemap-and-routes). The four `/shop…` routes and `/search` all render `ListingPage` from `features/catalog`; they differ only in the fixed filters they pass to it — department, category, sale or search term.

### 4.3 Conventions

These come from the starter and apply everywhere.

- **Route files stay thin.** They declare the path, its search params, its loader and any guard; read the URL; and pass what they read as props to a page component from a feature.
- **Import through barrels and the `@/` alias**: `@/features/cart`, `@/components/ui`, `@/lib`. Never import from inside another feature's folder.
- **Imports point one way.** Routes use features; features use components; everything may use `lib`, `types`, `constants` and `config`. `components/ui` never imports a feature. `components/commerce` and `components/layout` may call a feature's hooks through its barrel — the bag drawer needs `useCart()`. Nothing imports from `routes/`.
- **Feature files are named `<feature>.<role>.ts`**, where the role is `api`, `query`, `schemas`, `store` or `types`.
- **Interfaces carry an `I` prefix** (`IProduct`, `ICart`), as in the starter. The rest of this plan writes the bare names for readability.
- **Only `config/env.ts` reads `import.meta.env`.** Everything else imports `config`.
- **Styles sit next to what they style**, as nested `.scss` files. No BEM `__` or `--`: a part of a block is `block-part` (`header-inner`, written `&-inner` inside `.header { }`), and a variant is a second class (`icon-btn sm`, written `&.sm`). State classes keep the mockup's `is-` prefix (`is-active`). Media queries write the mockup's two breakpoints as numbers: `max-width: 720px` (mobile) and `max-width: 1024px` (tablet), or `min-width: 721px` and `1025px` for the other side.

### 4.4 Changes to the starter

The starter came with an example app — a sign-in page and a product list with add and edit — and settings for its own mock API. Make these changes in phase 0, before the first feature.

| In the starter | Change | Why |
|---|---|---|
| `features/products/`, `features/home/`, `routes/_authenticated.tsx`, `routes/_authenticated/`, `routes/login.tsx` | Delete; build the routes and features above | They are the starter's example pages |
| `features/auth/auth.store.ts` and the bearer token | Delete. Signed-in state comes from `useCustomer()`, a query on `GET /me` | The API signs in with an http-only session cookie (API_ENDPOINTS §1, NFR-15). A token in `localStorage` can be read by any script on the page |
| `lib/apiClient.ts` | Drop the `Authorization` interceptor. Add `withCredentials: true`, `withXSRFToken: true`, `xsrfCookieName: 'csrftoken'`, `xsrfHeaderName: 'X-CSRFToken'`. On a 401, invalidate the customer query instead of logging out | Cookies and the CSRF header are how both the mock server and Django authenticate |
| — | Call `GET /auth/csrf` once at start-up, before the first write | It sets the `csrftoken` cookie that Axios copies into the header |
| `types/apiResponse.types.ts` | Replace `IPaginatedResponse` and `IResponseError` with the API's cursor page and its `{ code, message, fields? }` error | The starter's shapes belong to a different API |
| `.env.example`, `.env` | `VITE_API_BASE_URL=http://localhost:4000/api/v1` | Where `mock-server` listens |
| `package.json` | Point `mock-api` at `npm --prefix ../mock-server start`; remove `express` and `cors` | The starter's own Express mock isn't in this repository; `mock-server/` replaces it |
| `tsconfig.app.json` | Add `"strict": true` | The plan assumes strict mode; the starter leaves it off |
| `lib/router.ts`, `routes/__root.tsx` | Add `context: { queryClient }` and `createRootRouteWithContext` (below) | Loaders reach the query cache through the router |
| `index.scss`, `styles/_variables.scss` | Replace the demo styles (`.btn`, `.field`, `.table` …) with the mockup's tokens and base; delete `_variables.scss` — breakpoints are written in each media query | The demo classes share names with the mockup's and would override them |
| `src/assets/react.svg`, `src/assets/vite.svg`, `public/icons.svg` | Delete | Template leftovers |

### 4.5 What the code looks like

```ts
// features/catalog/catalog.schemas.ts — filters, sort and loaded pages, kept in the URL
export const listingSearchSchema = z.object({
  size: z.array(z.string()).optional(),
  color: z.array(z.string()).optional(),
  priceMin: z.number().int().optional(),             // minor units, as the API takes them
  priceMax: z.number().int().optional(),
  inStock: z.boolean().optional(),
  sort: z.enum(['featured', 'newest', 'price_asc', 'price_desc', 'rating']).default('featured'),
  page: z.number().int().min(1).default(1),          // how many "Load more" pages are showing
});
export type IListingSearch = z.infer<typeof listingSearchSchema>;
```

```tsx
// routes/_shop/shop/$department/$category.tsx — thin: path, search params and data, then the page
import { createFileRoute } from '@tanstack/react-router';
import { ListingPage, listingQuery, listingSearchSchema } from '@/features/catalog';

export const Route = createFileRoute('/_shop/shop/$department/$category')({
  validateSearch: listingSearchSchema,                 // typed, validated, bad values dropped
  loaderDeps: ({ search }) => search,
  loader: ({ context, params, deps }) =>
    context.queryClient.ensureInfiniteQueryData(listingQuery({ ...params, ...deps })),
  component: CategoryListingRoute,
});

function CategoryListingRoute() {
  // the route reads the URL; the page gets props
  return <ListingPage filters={Route.useParams()} search={Route.useSearch()} />;
}
```

```tsx
// features/catalog/components/ListingPage.tsx — one page for every listing URL
export const ListingPage = ({ filters, search }: { filters: IListingFilters; search: IListingSearch }) => {
  const navigate = useNavigate();
  const { data } = useSuspenseInfiniteQuery(listingQuery({ ...filters, ...search }));
  const toggleInStock = () =>
    navigate({ to: '.', search: (prev) => ({ ...prev, inStock: !prev.inStock }), replace: true });
  // …
};
```

```tsx
// routes/_shop/account.tsx — a guarded layout
import { createFileRoute, redirect } from '@tanstack/react-router';
import { AccountLayout } from '@/features/account';
import { customerQuery } from '@/features/auth';

export const Route = createFileRoute('/_shop/account')({
  beforeLoad: async ({ context, location }) => {
    const { customer } = await context.queryClient.ensureQueryData(customerQuery());   // GET /me
    if (!customer) throw redirect({ to: '/login', search: { redirect: location.href } });
  },
  component: AccountLayout,
});
```

```ts
// lib/router.ts — the starter's file, plus the router context
import { createRouter } from '@tanstack/react-router';
import { routeTree } from '@/routeTree.gen';
import { queryClient } from './queryClient';

export const router = createRouter({
  routeTree,
  context: { queryClient },        // loaders reach the query cache through this
  defaultPreload: 'intent',        // hovering a link preloads its code and data
  defaultPreloadStaleTime: 0,      // TanStack Query, not the router, decides when data is stale
  scrollRestoration: true,
});
```

```tsx
// routes/__root.tsx
export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootLayout,           // <Outlet />, <Toaster />, router devtools in development
  notFoundComponent: NotFound,     // from @/features/content  ← 404.html
  errorComponent: ErrorScreen,
});
```

The router is at version 1 and its API has moved in small ways between releases — the plugin's import name and a few option names among them. Treat the snippets above as the shape, and confirm exact names against the [TanStack Router docs](https://tanstack.com/router/latest) as you build.

One thing a single-page app needs that a multi-page site gets for free: the host must serve `index.html` for every path (a "rewrite all to index" rule), or a refresh on `/products/…` returns a 404.

## 5. Component inventory

Every reusable piece in the mockup, the CSS it comes from, and the props it needs. Build them in this order — each group depends only on the ones above it. All are shown with their states on `design-system.html`.

### 5.1 Foundations — `components/ui`

| Component | Mockup CSS | Props | Notes |
|---|---|---|---|
| `Icon` | `.icon` | `name`, `size: sm·md·lg·xl`, `label?` | Renders `aria-hidden` unless `label` is given |
| `Logo` | `.logo` | `size: md·lg`, `href?` | Live text, not an image |
| `Container` | `.container` | `width: default·narrow·text` | |
| `Section` | `.section` | `tight`, `rule`, `flushTop` | |
| `SectionHead` | `.section-head` | `eyebrow`, `title`, `aside?` | |
| `Heading` | `.display-xl` … `.h5` | `as`, `size` | Children may include one `<em>` for the italic accent word |
| `Eyebrow` | `.eyebrow`, `.label` | `plain` | |
| `Media` | `.media` | `ratio: 4x5·3x4·1x1·3x2·16x9·2x3`, `src`, `alt`, `priority`, `sizes` | A plain `<img>` with `width`, `height`, `loading`, `srcset` and `sizes`; URLs come from the image CDN |
| `VisuallyHidden`, `SkipLink` | `.visually-hidden`, `.skip-link` | | |

### 5.2 Actions

| Component | Mockup CSS | Props | Notes |
|---|---|---|---|
| `Button` | `.btn` | `variant: primary·secondary·accent·ghost·inverse·inverse-outline`, `size: sm·md·lg`, `block`, `loading`, `disabled`, `href?`, `icon?` | Renders a link when `href` is set. `loading` sets `aria-busy` and blocks clicks |
| `LinkArrow` | `.link-arrow` | `href`, `direction: right·left` | |
| `IconButton` | `.icon-btn` | `label` (required), `variant: plain·bordered·solid`, `size: sm·md`, `pressed?`, `count?`, `tooltip?` | `label` becomes `aria-label` and the tooltip text |

### 5.3 Forms

| Component | Mockup CSS | Props | Notes |
|---|---|---|---|
| `Field` | `.field` | `label`, `hint?`, `error?`, `optional?` | Generates ids and wires `aria-describedby` and `aria-invalid` to its child |
| `Input` | `.input`, `.input-wrap` | native props, `leading?`, `trailing?` | |
| `PasswordInput` | `.input-wrap` | native props | Show/hide toggle built in |
| `Select` | `.select` | native props, `bare` | Native `<select>` — best on phones |
| `Textarea` | `.textarea` | native props | |
| `InputWithButton` | `.input-join` | `buttonLabel`, `onSubmit` | Promo code |
| `Checkbox`, `Radio` | `.check` | native props, `label`, `count?` | Native inputs, restyled |
| `Switch` | `.switch` | native props, `label`, `description?` | A checkbox with `role="switch"` |
| `QuantityStepper` | `.qty` | `value`, `min`, `max`, `size: sm·md`, `onChange` | |
| `FormGrid` | `.form-grid` | children; `FormGrid.Full`, `FormGrid.Third` | |
| `PasswordStrength` | `.strength` (auth.css) | `value` | |

### 5.4 Selection and navigation

| Component | Mockup CSS | Props | Notes |
|---|---|---|---|
| `SwatchGroup` | `.swatch-list`, `.swatch` | `options: {id, name, hex}[]`, `value`, `onChange`, `size` | Radio group; shows the selected name |
| `SizeGroup` | `.size-list`, `.size` | `options: {label, available}[]`, `value`, `onChange`, `size` | Radio group; unavailable options are disabled and struck through |
| `Chip` | `.chip` | `selected`, `count?`, `onRemove?`, `size`, `href?` | |
| `Segmented` | `.segmented` | `options`, `value`, `onChange`, `label` | |
| `OptionGroup`, `OptionCard` | `.option-group`, `.option-card` | `name`, `value`, `onChange`; card: `title`, `description?`, `end?`, `children?` (the reveal panel) | |
| `Tabs` | `.tabs`, `.tab` | `variant: line·bare`, `value`, `onChange`, items | Radix Tabs, styled |
| `Accordion` | `.accordion` | `size: md·lg`, items, `defaultOpen?` | Native `<details>` |
| `Breadcrumb` | `.breadcrumb` | `items: {label, href?}[]` | Also emits BreadcrumbList structured data |
| `Pagination` | `.pagination` | `page`, `pageCount`, `hrefFor` | Order history |
| `Steps` | `.steps` | `steps`, `current` | |

### 5.5 Display and feedback

| Component | Mockup CSS | Props | Notes |
|---|---|---|---|
| `Badge` | `.badge` | `tone: default·sale·dark·pine·outline·muted` | |
| `Status` | `.status` | `tone: neutral·success·warning·danger·info` | |
| `StockNotice` | `.notice` | `level: ok·low`, children | |
| `Price` | `.price` | `value: Money`, `compareAt?: Money`, `size?` | Adds "Was / Now" for screen readers |
| `Rating` | `.stars`, `.rating` | `value`, `count?`, `size`, `href?` | |
| `OrderTracker` | `.tracker` | `steps: {label, detail, state}[]` | |
| `Progress` | `.progress` | `value`, `max`, `tone`, `label` | |
| `Skeleton` | `.skeleton` | `width`, `height`, `ratio?` | |
| `Panel` | `.panel` | `tone: default·sunken`, `flush`, `title?`, `action?` | |
| `Table` | `.table`, `.table-scroll` | children | |
| `Divider` | `.divider` | children | |
| `PayMarks` | `.pay-marks` | `methods` | Swap text for official artwork |
| `Alert` | `.alert` | `tone`, `title`, children, `role?` | |
| `EmptyState` | `.empty` | `icon`, `title`, children, `action` | |
| `Tooltip` | `[data-tip]` | `text`, children | CSS-only is enough for icon labels |
| `Toaster`, `toast()` | `.toast-region`, `.toast` | `message`, `action?`, `duration?` | One live region, mounted once in `routes/__root.tsx` |
| `Drawer` | `.drawer` | `open`, `onClose`, `side: right·left`, `title`, `footer?` | Radix Dialog |
| `Modal` | `.modal` | `open`, `onClose`, `title`, `width?`, `footer?` | Radix Dialog; bottom sheet under 720px |

### 5.6 Commerce — `components/commerce`

| Component | Mockup source | Props | Notes |
|---|---|---|---|
| `ProductCard` | `.product-card` · `S.tpl.productCard` | `product: ProductSummary`, `compact?`, `priority?` | Includes hover image, badge, wishlist button, quick-add |
| `ProductGrid` | `.product-grid` | `columns`, children | |
| `ProductRail` | `.rail`, `.rail-nav` | `products`, `perView`, `title?` | Scroll-snap; no carousel library needed |
| `WishlistButton` | `.product-card__wish` | `productId`, `name` | |
| `LineItem` | `.line-item` · `S.tpl.lineItem` | `line: CartLine`, `variant: editable·mini` | |
| `Totals` | `.summary` · `S.tpl.totals` | `totals: Totals`, `final?` | |
| `PromoCode` | `S.tpl.promo`, `.promo-applied` | — (uses `useCart`) | |
| `ShippingMeter` | `.ship-meter` · `S.tpl.shipMeter` | `remaining: Money`, `threshold: Money` | |
| `OrderSummary` | `.panel--sunken` + the three above | `cart`, `editable?` | Shared by bag page, checkout and confirmation |
| `ExpressPay` | `.express` (checkout.css) | `methods` | Rendered by the gateway SDK in production |

### 5.7 Site frame — `components/layout`

| Component | Mockup source | Notes |
|---|---|---|
| `AnnouncementBar` | `.announce` | Messages from content |
| `Header` | `.header` · `S.tpl.header` | Sticky; three-zone grid: logo left, links centred, tools right. No dropdowns |
| `MobileNav` | `.mnav__*` · `S.tpl.mobileNav` | `Drawer side="left"` |
| `SearchPanel` | `.search` · `S.tpl.search` | Debounced suggestions |
| `CartDrawer` | `S.tpl.cartDrawer`, `.cart-upsell`, `.cart-foot__*` | `Drawer` + `ShippingMeter` + `LineItem`s |
| `Footer`, `NewsletterForm` | `.footer`, `.news-form` · `S.tpl.footer` | |
| `MinimalHeader`, `MinimalFooter` | `.header-min`, `.footer-min` | Checkout and sign-in |
| `PageHead` | `.page-head` | Breadcrumb + title + aside |

### 5.8 Page sections — `features/*`

These are used once each. Build them when you reach their page.

| Page | Sections (mockup class) |
|---|---|
| Home | `Hero` (`.hero`) · `PressStrip` (`.press`) · `ProductSection` ×2 — trending, best selling (`.home-head`, `.product-grid`) · `CollectionBanner` (`.banner`) · `Reviews` (`.voices`) · `PromoTiles` (`.tiles`, `.tile`) · `WhyChooseUs` (`.why`) |
| Listing | `SubcategoryChips` (`.subcats`) · `ListingToolbar` (`.toolbar`) · `FilterPanel` (`.filters`) · `ActiveFilters` · `PromoTile` (`.promo-tile`) · `LoadMore` |
| Product | `Gallery` (`.pdp__gallery`) · `ZoomModal` (`.modal--zoom`) · `BuyBox` · `FitScale` (`.fit-scale`) · `SizeGuideModal` (`.measure`) · `CompleteTheLook` (`.pair`) · `Reviews` (`.reviews`, `.histogram`, `.review`) · `ReviewForm` (`.rate`) · `StickyBuyBar` (`.buybar`) |
| Bag | `CartLine` (`.cart-line`) · `GiftAndNote` · `Reassurance` |
| Checkout | `CheckoutStep` (`.co-step`) · `ContactAndDelivery` · `ShippingMethods` · `PaymentMethods` · `MobileSummaryBar` |
| Payment return | `PaymentProcessing` · `PaymentDeclined` (`.pay`, `.spinner`) |
| Confirmation | `ConfirmationHeader` · `CreateAccountPrompt` (`.confirm__*`) |
| Sign-in | `AuthLayout` (`.auth`) · `SignInForm` · `RegisterForm` · `ForgotPasswordForm` |
| Account | `AccountNav` · `OrderCard` (`.order`) · `AddressCard` (`.address`) · `Preferences` (`.prefs`) |
| Content | `Stats` · `Split` · `MaterialCard` · `RepairsBand` · `StoreCard` · `HelpTopics` · `Faq` · `ContactForm` · `NotFound` (`.lost`) |

The six-digit code entry on `payment.html` (`.otp`) is **not** on this list: in production the bank renders that screen (see [REQUIREMENTS §7.1](REQUIREMENTS.md#71-what-the-mockup-shows-and-what-you-actually-build)).

## 6. State and data

### 6.1 Where each piece of state lives

| State | Lives in | Why |
|---|---|---|
| Department, category, filters, sort, search term, loaded count | **The URL** | Shareable, bookmarkable, Back works (PLP-01) |
| Selected colour on a product | The URL (`?color=olive`) | A shared link shows the right photos |
| Selected size, quantity, open accordion | Component state | Nobody shares these |
| Products, reviews, navigation, page content | TanStack Query, with a long `staleTime`; route loaders call `ensureQueryData`, and the router preloads them when a link is hovered | Nothing is fetched twice; pages feel instant on navigation |
| **Bag** | **The server**, keyed by an http-only cookie; mirrored in the TanStack Query cache with optimistic updates | Totals must be authoritative (CART-07); works across tabs |
| Wishlist | Guest: `localStorage` through a Zustand store. Signed in: the server. Merged on sign-in | WISH-02 |
| Checkout form | React Hook Form, with a draft saved to `sessionStorage` on change — **never card details** | CHK-07 |
| Which overlay is open; toasts | A Zustand UI store | Triggered from anywhere |
| The signed-in customer | An http-only session cookie; read through `useCustomer()` | NFR-15 |
| Grid density; inches or centimetres | `localStorage` | Small preferences |

### 6.2 The API seam

Components never call Axios or `fetch`. They call hooks built on TanStack Query; the hooks call their feature's `*.api.ts` functions; and only those touch `apiClient`. The contract they code against is [`API_ENDPOINTS.md`](API_ENDPOINTS.md). `mock-server/` implements it now and the Django backend will later, so switching is a change of `VITE_API_BASE_URL`, not of code.

```ts
// features/cart/cart.api.ts — one function per endpoint in API_ENDPOINTS §2.4
import { apiClient } from '@/lib';
import { cartSchema } from './cart.schemas';

// Every bag endpoint returns the whole updated Cart, totals included.
const toCart = (res: { data: unknown }) => cartSchema.parse(res.data);

export const getCart = async () => toCart(await apiClient.get('/cart'));
export const addLine = async (variantId: string, quantity: number) =>
  toCart(await apiClient.post('/cart/lines', { variantId, quantity }));
export const updateLine = async (lineId: string, quantity: number) =>
  toCart(await apiClient.patch(`/cart/lines/${lineId}`, { quantity }));
export const removeLine = async (lineId: string) => toCart(await apiClient.delete(`/cart/lines/${lineId}`));
export const applyPromo = async (code: string) => toCart(await apiClient.post('/cart/promo', { code }));   // 422 promo_invalid
export const removePromo = async () => toCart(await apiClient.delete('/cart/promo'));
```

```ts
// features/cart/cart.query.ts
export const cartKeys = { all: ['cart'] as const };

// Shared by route loaders (ensureQueryData) and components (useQuery): one key, one fetcher.
export const cartQuery = () => queryOptions({ queryKey: cartKeys.all, queryFn: getCart, staleTime: 0 });

export const useCart = () => {
  const queryClient = useQueryClient();
  const cart = useQuery(cartQuery());
  const add = useMutation({
    mutationFn: ({ variantId, quantity }: { variantId: string; quantity: number }) => addLine(variantId, quantity),
    onSuccess: (next) => queryClient.setQueryData(cartKeys.all, next),   // the server's totals win
  });
  // update, remove, applyPromo, removePromo: the same pattern, optimistic where it helps
  return { cart, add /* … */ };
};
```

The layers, from the screen down:

| Layer | File | Job |
|---|---|---|
| Component | `features/cart/components/CartLine.tsx` | Renders; calls a hook |
| Hook and query options | `features/cart/cart.query.ts` | Query keys and `queryOptions()` factories, shared by route loaders and hooks; `useQuery` / `useMutation`, optimistic updates, invalidation |
| API | `features/cart/cart.api.ts` | One function per endpoint; parses each response with the Zod schemas in `cart.schemas.ts` |
| HTTP | `lib/apiClient.ts` | The single Axios instance |
| Contract | [`API_ENDPOINTS.md`](API_ENDPOINTS.md) | Implemented by `mock-server/` now, by Django later |

```ts
// lib/apiClient.ts — the starter's file, switched from a bearer token to cookies (§4.4)
export const apiClient = axios.create({
  baseURL: config.api.baseUrl,       // http://localhost:4000/api/v1 in development
  timeout: config.api.timeout,
  withCredentials: true,             // session and bag cookies are http-only; the browser sends them
  withXSRFToken: true,               // send the CSRF header to the API's origin too
  xsrfCookieName: 'csrftoken',
  xsrfHeaderName: 'X-CSRFToken',
});
// The starter's response interceptor stays: every error gets a readable `message`
// (the API's own, else HTTP_ERROR_MESSAGES). Forms also read `code` and `fields` from the body.
```

Rules that keep the three state libraries from overlapping:

- **TanStack Query owns everything the server knows.** Never copy a query result into Zustand or `useState`.
- **TanStack Router owns everything in the URL.** Filters, sort, search term, selected colour. Never mirror it in a store.
- **Zustand owns the little that is left:** which overlay is open, the toast queue, the guest wishlist. Select single values (`useUI((s) => s.cartOpen)`) so components re-render only when theirs changes.
- **React Hook Form owns form values while they are being edited.** They leave the form only on a valid submit.
- **Zod schemas are written once** in `features/<area>/<area>.schemas.ts` and reused for the form resolver, the route's search params and the API function's response parsing.

The **mock backend already exists.** `mock-server/` holds the mockup's 25 products, with a variant for every colour and size — some on sale, some low on stock, some sold out — and keeps the mockup's test behaviours: `WELCOME10` and other promo codes apply, and a card ending `0002` is declined. `/__mock/accounts` lists the test accounts, codes and cards; adding `?__delay=3000` or `?__status=500` to any request shows loading and error states. See [`mock-server/README.md`](../mock-server/README.md).

It is not throwaway. It stays as the backend for end-to-end tests, and for local development after Django exists.

### 6.3 The payment seam

```ts
// features/checkout/payments/payment.types.ts
export interface PaymentProvider {
  id: string;                                          // 'card' | 'paypal' | 'wallet' | 'cod'
  label: string;
  isAvailable(ctx: { country: string; total: Money }): boolean;
  Fields?: React.ComponentType;                        // gateway-hosted card fields, if any
  start(order: Order, returnUrl: string): Promise<
    | { type: 'confirmed' }                            // e.g. cash on delivery
    | { type: 'redirect'; url: string }                // PayPal, wallets
    | { type: 'handled' }                              // the SDK showed 3-D Secure inline and resolved
    | { type: 'failed'; reason?: string }
  >;
}
```

Checkout renders one `OptionCard` per available provider and calls `start()`. Whatever the browser reports, the order only becomes "confirmed" when the gateway's webhook says so (PAY-04); the return page polls `getOrderStatus` until it does.

## 7. Phases

Effort is in working days for one developer who knows React, and is a planning estimate, not a commitment. Integration with the real backend (phase 9) varies most. Two developers can work in parallel from phase 4 onward — one on browsing, one on bag and checkout.

| # | Phase | Days | Ends with |
|---|---|---|---|
| 0 | Decide and set up | 2–3 | A deployed, empty app with CI |
| 1 | Foundations | 2–3 | Tokens, type and layout on a real route |
| 2 | Primitives | 6–8 | Every `ui` component on the design-system route |
| 3 | Data seam and site frame | 5–6 | Header, footer, search and a product grid on mock data |
| 4 | Browsing | 8–10 | Home, listing and product pages |
| 5 | Bag and wishlist | 4–5 | Add, edit, promo, save |
| 6 | Checkout and payment | 8–10 | **Milestone A: a full purchase on mock data** |
| 7 | Accounts | 5–6 | Sign-in, orders, addresses, profile |
| 8 | Content, search engines, analytics | 3–4 | Story, help, 404, metadata, events |
| 9 | Real backend and gateway | 8–12 | **Milestone B: a real test-mode order** |
| 10 | Hardening and launch | 5–6 | Live |
| | **Total** | **56–73** | Roughly three to four months for one person |

### Phase 0 — Decide and set up

- [ ] Settle decisions 1–3 in [REQUIREMENTS §13](REQUIREMENTS.md#13-decisions-needed): market, backend, gateway. (The framework is settled: React with Vite.)
- [ ] Open sandbox accounts with the chosen backend and gateway. **Spend half a day making one test payment with the gateway's own sample code** — this exposes most integration surprises before they can affect the design.
- [x] Create the project: `store-front/`, from the team's React starter — Vite, TanStack Router (with its Vite plugin), TanStack Query, Axios, Zustand, React Hook Form, Zod, ESLint.
- [ ] Add what the starter lacks: Radix Primitives, Prettier, Vitest, Testing Library, Playwright, `@axe-core/playwright`.
- [ ] Make the [changes to the starter](#44-changes-to-the-starter), including TypeScript strict mode.
- [ ] CI on every pull request: type-check, lint, unit tests, build. Preview deployment per branch.
- [ ] Copy the mockup into the repository as `/mockup` — it's the visual reference for tests.

**Done when:** a "hello" page deploys automatically from the main branch, and a failing test blocks a merge.

### Phase 1 — Foundations

- [ ] Convert `tokens.css` and `base.css` to SCSS in `src/styles/` (`_tokens.scss`, `_base.scss`) and load them from `index.scss` in place of the starter's demo styles.
- [ ] Self-host Fraunces and Source Sans 3 as variable fonts; map them to `--font-display` and `--font-sans`; preload.
- [ ] `Icon` (port `icons.js`), `Logo`, `Container`, `Section`, `SectionHead`, `Heading`, `Eyebrow`, `Media`.
- [ ] Start the `/design-system` route with colour, type and spacing sections. It can read the same tokens the mockup's page does.

**Done when:** the type scale and colour swatches on `/design-system` are indistinguishable from the mockup's at 390 and 1440 pixels, and there is no layout shift when fonts load.

### Phase 2 — Primitives

- [ ] Everything in sections 5.2 to 5.5, in that order.
- [ ] For each: move its CSS block out of `components.css` into its own file; write the component; add it to `/design-system` with all its states; write a test that covers its variants and keyboard behaviour.
- [ ] `Drawer` and `Modal` on Radix Dialog: confirm focus trap, Escape, backdrop click, scroll lock, focus return (GLB-07).
- [ ] `Toaster` mounted once, with an `aria-live` region.

**Done when:** `/design-system` shows every primitive in every state; each can be operated by keyboard alone; an axe scan of the route reports nothing.

### Phase 3 — Data seam and site frame

- [ ] Write the types from REQUIREMENTS §8 in `src/types/`.
- [ ] Run `mock-server/` and point `apiClient` at it with cookies and CSRF ([§4.4](#44-changes-to-the-starter)); write `catalog.api.ts`, `catalog.schemas.ts` and `catalog.query.ts`.
- [ ] `formatMoney`, `formatDateRange`.
- [ ] `Price`, `Badge` logic (CARD-02), `Rating`, `ProductCard`, `ProductGrid`, `ProductRail`, `WishlistButton` (guest store only for now).
- [ ] `AnnouncementBar`, `Header`, `MobileNav`, `SearchPanel`, `Footer`, `NewsletterForm`; `ShopLayout`.
- [ ] UI store: open overlay, toasts.

**Done when:** a temporary page shows the full header and footer around a grid of products from `mock-server`; the mobile menu and search work by keyboard; resizing through 1024px swaps navigation for the burger.

### Phase 4 — Browsing

- [ ] **Product page first** — it's the most common landing page and the start of the purchase flow. Gallery, buy box, colour and size selection, size guide, accordions, sticky bar, related products. "Add to bag" can show a toast for now.
- [ ] **Listing.** Read all state from the URL; declare it once as a Zod schema in the route's `validateSearch`; write changes back with `navigate({ search, replace: true })` so Back isn't polluted. Sidebar on desktop, drawer below 1024px. Skeletons, load more, empty state.
- [ ] **Home.** Section by section from `index.html`. Content from a typed config or the CMS, never inline.
- [ ] Reviews (read-only) and "Complete the look" if time allows — both are priority S.
- [ ] Metadata and structured data for product and listing pages (PDP-20, PLP-16).

**Done when:** requirements HOME-01–05, PLP-01–16 and PDP-01–20 marked M pass; a filtered listing URL pasted into a new tab shows the same products; each of the three pages matches the mockup at three widths.

### Phase 5 — Bag and wishlist

- [ ] `useCart()` with optimistic add, update and remove, reconciling with the server response.
- [ ] `LineItem`, `ShippingMeter`, `Totals`, `PromoCode`, `OrderSummary`.
- [ ] `CartDrawer`, opened by any add-to-bag.
- [ ] Bag page: gift option, note, move to wishlist, cross-sell rail, empty state.
- [ ] Wishlist page; header counts.
- [ ] Wire quick-add on `ProductCard`.

**Done when:** CART-01–12 and WISH-01–04 pass; the bag survives a reload and is the same in two tabs; `WELCOME10` applies and can be removed; an invalid code shows an inline error.

### Phase 6 — Checkout and payment

- [ ] Zod schemas for contact, address and billing; `CheckoutStep` with the collapse-to-summary behaviour.
- [ ] Draft persistence to `sessionStorage` (never card data).
- [ ] `ShippingMethods`, totals updating on change.
- [ ] `PaymentProvider` interface; a **mock provider** that reproduces the mockup: success, decline on `…0002`, redirect.
- [ ] `PaymentMethods` rendering one `OptionCard` per provider.
- [ ] Payment return page: processing, declined, and the "still confirming" timeout.
- [ ] Confirmation page; guest create-account prompt.
- [ ] Idempotency key generated per checkout attempt; final button disabled while in flight.
- [ ] Playwright test for flows 5.1 and 5.2 in REQUIREMENTS.

**Milestone A — done when:** on mock data, a new visitor on a phone-sized screen can go from a product page to the confirmation page using only the keyboard; a declined payment returns them to the payment step with every field still filled; double-clicking "Pay" creates one order; the end-to-end test runs in CI.

### Phase 7 — Accounts

- [ ] Sign-in, registration, forgot password, reset password (new screen — REQUIREMENTS §14).
- [ ] Session handling; `?redirect=` return path; route protection for `/account`.
- [ ] Merge guest bag and wishlist on sign-in.
- [ ] Account layout and the four sections; order detail page.
- [ ] Checkout pre-fills from the default address (CHK-18).

**Done when:** AUTH-01–05, AUTH-07 and ACC-01–07 pass; signing in mid-checkout returns to checkout with the bag intact.

### Phase 8 — Content, search engines, analytics

- [ ] Our story, help and contact, not found, legal template, cookie consent.
- [ ] Per-page `<title>`, description, canonical URL and `noindex` on private pages, rendered from each page component.
- [ ] **Pre-rendering for product, category and content pages** so crawlers and link previews receive real HTML with Open Graph tags and structured data — at build time, or through the host's pre-render service.
- [ ] Sitemap and robots rules: generated by a build script from the catalogue API, or served by the backend.
- [ ] `track()` and the events in REQUIREMENTS §11, gated by consent.
- [ ] Error tracking wired to releases.

**Done when:** CNT-01–05 and NFR-24–27 pass; `purchase` fires exactly once per order across a refresh.

### Phase 9 — Real backend and gateway

- [ ] Point `VITE_API_BASE_URL` at the Django staging API and run the end-to-end suite. Fix any differences in the features' `*.api.ts` and `*.schemas.ts` files, one area at a time: catalogue → bag → checkout → account.
- [ ] Write the real `PaymentProvider`(s): hosted card fields styled with the design tokens, redirect methods. The **webhook endpoint lives on the backend**, not in this app — a browser-only app cannot receive one or hold a secret key. Confirm the backend verifies the signature and exposes order status for the return page to poll.
- [ ] Transactional emails.
- [ ] Load real products and photography.
- [ ] Image CDN configuration and `sizes` attributes.

**Milestone B — done when:** a test-mode order placed on the staging site appears in the backend's admin as paid, the customer receives the email, and closing the browser tab during bank verification still results in a confirmed order once the webhook arrives.

### Phase 10 — Hardening and launch

- [ ] Accessibility: axe on every route; a manual pass with a screen reader on the purchase flow; 200% zoom.
- [ ] Performance: Lighthouse budget in CI; check NFR-01 on a mid-range phone on a throttled connection.
- [ ] Cross-browser pass on the browsers in NFR-19, on real iOS and Android devices.
- [ ] Error states: kill the API mid-flow and check every page degrades sensibly (NFR-21, NFR-22).
- [ ] Security review against NFR-13–18.
- [ ] Work through the [launch checklist](#11-launch-checklist).

**Done when:** the checklist is complete and a real, small-value order has been placed and refunded in production.

## 8. Testing

| Layer | Tool | What it covers |
|---|---|---|
| Unit | Vitest | `formatMoney`, date ranges, badge priority, Zod schemas |
| Component | Vitest + Testing Library | Each primitive: variants render, keyboard works, accessible name present |
| End-to-end | Playwright against `mock-server/` | The four flows in REQUIREMENTS §5; filters round-tripping through the URL; bag merge on sign-in |
| Visual | Playwright screenshots | Each route at 390, 900 and 1440 pixels, compared with the same capture of the mockup page |
| Accessibility | `@axe-core/playwright` | Every route, plus each overlay while open |
| Performance | Lighthouse CI | Budgets from NFR-01 on home, listing, product, checkout |
| Contract | The end-to-end suite run against the Django staging API | That the real backend behaves as the mock promised |

Three tests are worth writing before any others, because they protect revenue: **guest purchase succeeds**, **declined payment recovers**, **double submit creates one order**.

## 9. Definition of done

A component is done when:

- it matches `design-system.html` in every state shown there;
- it works with keyboard alone and has an accessible name;
- it takes its colours, sizes and timings from tokens only;
- it has a test and an entry on `/design-system`.

A page is done when:

- every Must requirement for it passes;
- it matches the mockup at 390, 900 and 1440 pixels;
- it has loading, empty and error states;
- an axe scan is clean and Lighthouse is within budget;
- it has a title, a description and the right indexing rule.

## 10. Risks

| Risk | Likelihood | What reduces it |
|---|---|---|
| The backend decision drags on and blocks the interface | High | `mock-server/`, which already implements the API contract. Interface work never waits. |
| The gateway behaves differently from the mockup's payment screens | High | The half-day spike in phase 0; the `PaymentProvider` seam; REQUIREMENTS §7.1 already separates what you build from what the gateway renders |
| Shared links show no preview, or pages are indexed late, because the app renders in the browser | High unless handled | Pre-rendering in phase 8; test with each network's link-preview debugger before launch |
| A secret key ends up in the browser bundle | Medium | Only `VITE_`-prefixed variables reach the client — never give a secret that prefix. Payment secrets, webhook verification and price calculation stay on the backend |
| The React build drifts visually from the mockup | Medium | CSS ported rule for rule, only the class names change; screenshot comparison in CI |
| The real backend's data doesn't fit the types (variants, facets, totals) | Medium | Run the catalogue against staging early in phase 9 and adjust `src/types/` and the schemas once, in one place |
| Scope grows — reviews, journal, returns | Medium | Priorities in REQUIREMENTS; anything S or C needs a conscious decision to pull forward |
| Slow pages from large photographs | Medium | `Media` enforces sizes and lazy loading from day one; image CDN in phase 9 |
| Hosted card fields don't match the design | Low | Most gateways accept font, colour, border and radius settings; pass the token values |
| Quick-add and hover image don't exist on touch devices | Low | Already designed: the heart is always visible and the card links through (CARD-04) |

## 11. Launch checklist

- [ ] Every placeholder in the mockup's README ("What is placeholder") has been replaced
- [ ] Real products, prices, stock and photography loaded and spot-checked
- [ ] Payment gateway in live mode; webhook endpoint registered and verified; a real order placed and refunded
- [ ] Shipping rates, free-shipping threshold and tax checked against three real addresses
- [ ] Transactional emails received and readable on a phone
- [ ] Legal pages published and linked from the footer and checkout
- [ ] Cookie consent working; analytics receiving `purchase` with the right value
- [ ] Domain, HTTPS and redirects (www, trailing slashes) in place
- [ ] Sitemap submitted; private routes `noindex`
- [ ] 404 and 500 pages in place; error tracking receiving events
- [ ] `/design-system` excluded from the production build; `VITE_API_BASE_URL` points at the live API, not `mock-server`
- [ ] Support inbox monitored; FAQ answers reviewed by whoever answers the emails
- [ ] Rollback plan: the previous deployment can be restored in one step

## 12. Appendix: icon names

The plan recommends porting the mockup's sprite as it is. If you prefer `lucide-react`, most names are identical; these differ. Lucide has renamed icons over time, so confirm each on [lucide.dev](https://lucide.dev/icons) before relying on this table.

| Mockup name | Lucide icon |
|---|---|
| `bag` | `shopping-bag` |
| `close` | `x` |
| `check-circle` · `x-circle` | `circle-check` · `circle-x` |
| `alert` | `triangle-alert` |
| `returns` | `undo-2` |
| `shield` | `shield-check` |
| `sliders` | `sliders-horizontal` |
| `grid-2` · `grid-3` · `grid-4` | `columns-2` · `columns-3` · `columns-4` |
| `trash` | `trash-2` |
| `card` | `credit-card` |
| `pin` | `map-pin` |
| `chat` | `message-square` |
| `logout` | `log-out` |
| `edit` | `pencil` |
| `expand` | `maximize` |
| `cash` · `bank` | `banknote` · `landmark` |
| `zoom` | `zoom-in` |
| `filter` | `funnel` |
| `more` | `ellipsis` |
| `home` | `house` |
| `hanger`, `instagram`, `pinterest`, `tiktok` | Keep the mockup's own drawings — Lucide has no hanger and no longer maintains brand icons |
