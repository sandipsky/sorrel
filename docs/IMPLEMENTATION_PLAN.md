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
3. **Put a seam in front of the backend.** The interface talks to a small `commerce` interface. A mock implementation, seeded from the mockup's `data.js`, comes first; the real backend replaces it without changing a component.
4. **Put the same seam in front of payments.** One `PaymentProvider` interface, one adapter per gateway.
5. **Let the mockup be the test.** Every React page is compared, by screenshot, against the mockup page it came from.

## 2. Stack

| Concern | Recommendation | Why | Alternative |
|---|---|---|---|
| App | **React** with **Vite** and **TypeScript** in strict mode — a client-rendered single-page app | Fast builds, no server to run, and the output is static files that any host or CDN can serve | — |
| Routing | **TanStack Router**, file-based, with its Vite plugin | Routes, params and search params are fully typed; search params are validated with Zod, which suits a listing page whose whole state lives in the URL; loaders work hand in hand with TanStack Query |
| Styling | **The existing CSS**, split into one file per component, with the same class names | Zero visual drift from the mockup, nothing to learn, and BEM naming already prevents collisions | CSS Modules, if you later want hard scoping. Not Tailwind — it would mean rewriting finished work. |
| Accessible behaviour | **Radix Primitives** for Dialog (drawer, modal) and Tabs; native elements for everything else | Focus trapping, scroll locking and focus return are easy to get subtly wrong. The rest of the mockup already uses native `<details>`, radios and checkboxes, which are accessible as they are. | React Aria Components |
| Server data | **TanStack Query** for everything that comes from the API — products, listings, bag, wishlist, account | Caching, retries, background refresh and optimistic updates without hand-rolled state |
| HTTP | **Axios** — one configured instance in `lib/http.ts` | One place for the base URL, cookies (`withCredentials`), timeouts and turning API errors into typed `CommerceError`s |
| Page metadata | React 19's built-in `<title>`, `<meta>` and `<link>` — rendered inside any component, hoisted to `<head>` automatically | Per-page titles, descriptions and canonical URLs with no extra library | `react-helmet-async` on older React |
| Client state | **Zustand**, small stores only: open overlay, toasts, guest wishlist (with the `persist` middleware) | Server data stays in TanStack Query; Zustand holds only what the server doesn't know |
| Forms | **React Hook Form** + **Zod** (through `@hookform/resolvers`) | Validation on blur, focus on first error and preserved input (CHK-06, CHK-07) come almost free; the same schemas type the form, the search params and the API responses |
| Mock API | **MSW** (Mock Service Worker) | The same mock serves development, component tests and end-to-end tests | A local JSON server |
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
| `assets/css/tokens.css`, `base.css` | Imported once in `main.tsx`, unchanged |
| A block in `components.css` (e.g. everything starting `.btn`) | `components/ui/Button/Button.css`, imported by `Button.tsx` |
| A modifier class (`.btn--secondary`, `.btn--lg`) | A prop (`variant="secondary"`, `size="lg"`) |
| A state class (`.is-loading`, `.is-invalid`, `.is-open`) | A prop or internal state that toggles the same class |
| A template in `layout.js` (`S.tpl.productCard`) | A component (`<ProductCard>`) rendering the same markup |
| A `data-` hook (`data-open="cart-drawer"`, `data-quick-add`) | An event handler or a store action |
| A page stylesheet in `css/pages/` | CSS files next to that page's section components |
| `window.SORREL` helpers | Hooks and utilities — see below |

| Mockup helper | Becomes |
|---|---|
| `S.cart.*` | `useCart()` — a query plus `add`, `update`, `remove`, `applyPromo` mutations |
| `S.wish.*` | `useWishlist()` |
| `S.toast(html)` | `toast({ message, action? })` from the UI store |
| `S.open(id)` / `S.close()` | Each `<Drawer>` / `<Modal>` controlled by its own `open` prop; the bag drawer through `useUI().openCart()` |
| `S.validate(form)` | A Zod schema passed to React Hook Form |
| `S.pick('best', 4)`, `data-products="…"` | `commerce.listProducts({ sort: 'best', limit: 4 })` inside a `<ProductRail>` |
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

```
index.html                    Vite entry: fonts, favicon, <div id="root">
vite.config.ts                React plugin + TanStack Router plugin (generates the route tree)
src/
├── main.tsx                  imports tokens.css + base.css; creates the QueryClient and the router
├── routeTree.gen.ts          generated by the router plugin — never edited by hand
│
├── routes/                   one file per URL; the file name is the path
│   ├── __root.tsx                    providers' outlet, toaster, error and not-found screens  ← 404.html
│   ├── _shop.tsx                     layout: announcement bar, header, <Outlet />, footer, bag drawer, search
│   ├── _shop/index.tsx               /                       ← index.html
│   ├── _shop/shop.tsx                /shop?gender=&category= ← shop.html (search too: ?q=)
│   ├── _shop/products.$slug.tsx      /products/$slug         ← product.html
│   ├── _shop/cart.tsx                /cart                   ← cart.html
│   ├── _shop/wishlist.tsx            /wishlist               ← wishlist.html
│   ├── _shop/about.tsx · help.tsx    /about, /help           ← about.html, help.html
│   ├── _shop/account.tsx             layout: account navigation; redirects to /login if signed out
│   ├── _shop/account/index.tsx · orders.tsx · orders.$id.tsx · addresses.tsx · profile.tsx   ← account.html
│   ├── _checkout.tsx                 layout: minimal header and footer, no navigation
│   ├── _checkout/checkout.tsx        /checkout               ← checkout.html
│   ├── _checkout/checkout.payment.tsx   /checkout/payment    ← payment.html (processing / declined)
│   ├── _checkout/order.$id.confirmed.tsx  /order/$id/confirmed ← order-confirmation.html
│   ├── _auth.tsx                     layout: split sign-in frame
│   ├── _auth/login.tsx · forgot-password.tsx · reset-password.tsx
│   └── design-system.tsx             ← design-system.html (development builds only)
│
├── components/
│   ├── ui/            primitives with no knowledge of commerce: Button, Field, Drawer …
│   ├── commerce/      ProductCard, Price, LineItem, Totals …
│   └── layout/        Header, Footer, CartDrawer …
│
├── features/          one folder per area; page sections, hooks and schemas live together
│   ├── home/ · catalog/ · product/ · cart/ · checkout/ · account/ · auth/ · wishlist/ · content/
│
├── lib/
│   ├── commerce/      types.ts · index.ts (the interface) · adapters/mock · adapters/<backend>
│   ├── payments/      types.ts · adapters/<gateway>
│   ├── http.ts        the single Axios instance
│   ├── queries.ts     queryOptions() factories shared by route loaders and hooks
│   ├── analytics.ts   one track() function; events from REQUIREMENTS §11
│   └── format.ts      money, dates, plurals
│
├── stores/            ui.ts (overlays, toasts) · wishlist.ts (guest)
├── styles/            tokens.css · base.css
└── mocks/             MSW handlers + seed data converted from the mockup's data.js
```

Files starting with `_` are layout routes: they wrap their children but add nothing to the URL. `$slug` is a path parameter. Route files stay thin — they declare the path, its search params and its data, then render a page component from `features/`.

```tsx
// routes/_shop/shop.tsx — the listing: its whole state is the URL
const listingSearch = z.object({
  gender: z.enum(['women', 'men', 'unisex']).optional(),
  category: z.string().optional(),
  size: z.array(z.string()).optional(),
  price: z.array(z.string()).optional(),
  sale: z.boolean().optional(),
  q: z.string().optional(),
  sort: z.enum(['featured', 'new', 'price-asc', 'price-desc']).default('featured'),
});

export const Route = createFileRoute('/_shop/shop')({
  validateSearch: listingSearch,                       // typed, validated, bad values dropped
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(listingQuery(deps)),
  component: ListingPage,
});

// inside ListingPage
const search = Route.useSearch();
const navigate = Route.useNavigate();
const { data } = useSuspenseQuery(listingQuery(search));
const toggleSale = () => navigate({ search: (prev) => ({ ...prev, sale: !prev.sale }), replace: true });
```

```tsx
// routes/_shop/account.tsx — a guarded layout
export const Route = createFileRoute('/_shop/account')({
  beforeLoad: async ({ context, location }) => {
    const customer = await context.queryClient.ensureQueryData(customerQuery());
    if (!customer) throw redirect({ to: '/login', search: { next: location.href } });
  },
  component: AccountLayout,
});
```

```tsx
// main.tsx
const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000 } } });
const router = createRouter({
  routeTree,
  context: { queryClient },        // loaders reach the query cache through this
  defaultPreload: 'intent',        // hovering a link preloads its code and data
  scrollRestoration: true,
});
```

The router is at version 1 and its API has moved in small ways between releases — the plugin's import name and a few option names among them. Treat the snippets above as the shape, and confirm exact names against the [TanStack Router docs](https://tanstack.com/router/latest) when you set the project up.

One thing a single-page app needs that a multi-page site gets for free: the host must serve `index.html` for every path (a "rewrite all to index" rule), or a refresh on `/products/…` returns a 404.

Each component is a folder: `Button/Button.tsx`, `Button.css`, `Button.test.tsx`, `index.ts`.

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
| `Toaster`, `toast()` | `.toast-region`, `.toast` | `message`, `action?`, `duration?` | One live region mounted in `main.tsx` |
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

### 6.2 The commerce seam

Components never call Axios or `fetch`. They call hooks built on TanStack Query, and those hooks call this interface, and only this:

```ts
// lib/commerce/index.ts
export interface Commerce {
  listProducts(q: ListingQuery): Promise<ListingResponse>;
  getProduct(slug: string): Promise<Product | null>;
  getReviews(slug: string, q: ReviewQuery): Promise<Page<Review>>;
  suggest(term: string): Promise<ProductSummary[]>;

  getCart(): Promise<Cart>;
  addLine(variantId: string, quantity: number): Promise<Cart>;
  updateLine(lineId: string, quantity: number): Promise<Cart>;
  removeLine(lineId: string): Promise<Cart>;
  applyPromo(code: string): Promise<Cart>;      // throws CommerceError('promo_invalid')
  removePromo(): Promise<Cart>;

  setContact(email: string, marketing: boolean): Promise<Cart>;
  setAddress(shipping: Address, billing?: Address): Promise<Cart>;
  getShippingMethods(): Promise<ShippingMethod[]>;
  setShippingMethod(id: string): Promise<Cart>;
  completeCheckout(input: { paymentMethod: string; idempotencyKey: string }): Promise<CheckoutResult>;
  getOrderStatus(id: string, token?: string): Promise<Order>;

  // auth, account, wishlist, content … same pattern
}

export const commerce: Commerce = createAdapter(import.meta.env.VITE_COMMERCE_ADAPTER);  // 'mock' | '<backend>'
```

The layers, from the screen down:

| Layer | File | Job |
|---|---|---|
| Component | `features/cart/CartDrawer.tsx` | Renders; calls a hook |
| Hook | `features/cart/useCart.ts` | `useQuery` / `useMutation`, optimistic updates, invalidation |
| Query options | `lib/queries.ts` | One `queryOptions()` factory per resource, so loaders and hooks share the same key and fetcher |
| Interface | `lib/commerce/index.ts` | The `Commerce` contract above |
| Adapter | `lib/commerce/adapters/<backend>.ts` | Maps the backend's JSON to our types; validates responses with Zod |
| HTTP | `lib/http.ts` | The single Axios instance |

```ts
// lib/http.ts
export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,             // session and bag cookies are http-only; the browser sends them
  timeout: 15_000,
});
http.interceptors.response.use(
  (res) => res,
  (err) => Promise.reject(toCommerceError(err)),   // one error shape for the whole app
);

// lib/queries.ts
export const productQuery = (slug: string) =>
  queryOptions({ queryKey: ['product', slug], queryFn: () => commerce.getProduct(slug) });
export const cartQuery = () =>
  queryOptions({ queryKey: ['cart'], queryFn: () => commerce.getCart(), staleTime: 0 });
```

Rules that keep the three state libraries from overlapping:

- **TanStack Query owns everything the server knows.** Never copy a query result into Zustand or `useState`.
- **TanStack Router owns everything in the URL.** Filters, sort, search term, selected colour. Never mirror it in a store.
- **Zustand owns the little that is left:** which overlay is open, the toast queue, the guest wishlist. Select single values (`useUI((s) => s.cartOpen)`) so components re-render only when theirs changes.
- **React Hook Form owns form values while they are being edited.** They leave the form only on a valid submit.
- **Zod schemas are written once** in `features/*/schemas.ts` and reused for the form resolver, the route's search params and the adapter's response parsing.

The **mock adapter** is built first. Convert the mockup's `data.js` into seed data shaped like the types in [REQUIREMENTS §8](REQUIREMENTS.md#8-data-model) — expand each product's `colors × sizes` into variants, with `stock: 0` for the sizes listed in `soldOut`. Copy the totals arithmetic from `S.cart.totals` in `app.js` and the promo code `WELCOME10`. Keep the mockup's test behaviours: a card ending `0002` is declined; the password `wrong` fails.

The mock adapter is not throwaway. It stays as the backend for component tests, end-to-end tests and preview deployments.

### 6.3 The payment seam

```ts
// lib/payments/types.ts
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
- [ ] Create the project with Vite's React + TypeScript template; add TanStack Router (with its Vite plugin), TanStack Query, Axios, Zustand, React Hook Form, Zod, TypeScript strict mode, ESLint, Prettier, Vitest, Playwright.
- [ ] CI on every pull request: type-check, lint, unit tests, build. Preview deployment per branch.
- [ ] Copy the mockup into the repository as `/mockup` — it's the visual reference for tests.

**Done when:** a "hello" page deploys automatically from the main branch, and a failing test blocks a merge.

### Phase 1 — Foundations

- [ ] Import `tokens.css` and `base.css` in `main.tsx`, unchanged.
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

- [ ] Write the types from REQUIREMENTS §8 and the `Commerce` interface.
- [ ] Build the mock adapter and MSW handlers from `data.js`.
- [ ] `formatMoney`, `formatDateRange`.
- [ ] `Price`, `Badge` logic (CARD-02), `Rating`, `ProductCard`, `ProductGrid`, `ProductRail`, `WishlistButton` (guest store only for now).
- [ ] `AnnouncementBar`, `Header`, `MobileNav`, `SearchPanel`, `Footer`, `NewsletterForm`; `ShopLayout`.
- [ ] UI store: open overlay, toasts.

**Done when:** a temporary page shows the full header and footer around a grid of products from the mock adapter; the mobile menu and search work by keyboard; resizing through 1024px swaps navigation for the burger.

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
- [ ] Session handling; `?next=` return path; route protection for `/account`.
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

- [ ] Write the real `Commerce` adapter, one method group at a time: catalogue → bag → checkout → account. Run the existing end-to-end tests against it after each group.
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
| Unit | Vitest | `formatMoney`, date ranges, badge priority, Zod schemas, the mock adapter's totals |
| Component | Vitest + Testing Library | Each primitive: variants render, keyboard works, accessible name present |
| End-to-end | Playwright against the mock adapter | The four flows in REQUIREMENTS §5; filters round-tripping through the URL; bag merge on sign-in |
| Visual | Playwright screenshots | Each route at 390, 900 and 1440 pixels, compared with the same capture of the mockup page |
| Accessibility | `@axe-core/playwright` | Every route, plus each overlay while open |
| Performance | Lighthouse CI | Budgets from NFR-01 on home, listing, product, checkout |
| Contract | The end-to-end suite run against the real adapter on staging | That the real backend behaves as the mock promised |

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
| The backend decision drags on and blocks the interface | High | The mock adapter (phase 3). Interface work never waits. |
| The gateway behaves differently from the mockup's payment screens | High | The half-day spike in phase 0; the `PaymentProvider` seam; REQUIREMENTS §7.1 already separates what you build from what the gateway renders |
| Shared links show no preview, or pages are indexed late, because the app renders in the browser | High unless handled | Pre-rendering in phase 8; test with each network's link-preview debugger before launch |
| A secret key ends up in the browser bundle | Medium | Only `VITE_`-prefixed variables reach the client — never give a secret that prefix. Payment secrets, webhook verification and price calculation stay on the backend |
| The React build drifts visually from the mockup | Medium | CSS ported unchanged; screenshot comparison in CI |
| The real backend's data doesn't fit the types (variants, facets, totals) | Medium | Write the adapter's catalogue methods early in phase 9 and adjust types once, in one place |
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
- [ ] Mock adapter and `/design-system` excluded from the production build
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
