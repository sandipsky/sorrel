# Storefront project structure

**Status:** Draft 1.0 · December 2026
**Read with:** [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md) — section 4 for the conventions and the changes the starter needs, section 5 for what each component does; [`API_ENDPOINTS.md`](API_ENDPOINTS.md) for the endpoints each `*.api.ts` file calls; [`REQUIREMENTS.md` §4](REQUIREMENTS.md#4-sitemap-and-routes) for the URLs.

Every folder and file the storefront in `store-front/` will have at launch. Use it to decide where a new file goes, and to check that nothing on the list is missing before launch.

Two marks show what already exists:

- **(starter)** — in the repository now, kept as it is.
- **(starter, changes)** — in the repository now, but changes before the first feature is built. [Plan §4.4](IMPLEMENTATION_PLAN.md#44-changes-to-the-starter) says how.

Everything unmarked is still to be written.

## Contents

1. [Top level](#1-top-level)
2. [`src/` at a glance](#2-src-at-a-glance)
3. [Shared code](#3-shared-code)
4. [Routes](#4-routes)
5. [Components](#5-components)
6. [Features](#6-features)
7. [Tests](#7-tests)
8. [Starter files that go](#8-starter-files-that-go)
9. [Open points](#9-open-points)

---

## 1. Top level

```
store-front/
├── .env                          local settings; git-ignored                                (starter, changes)
├── .env.example                  VITE_APP_ENV · VITE_API_BASE_URL · VITE_API_TIMEOUT         (starter, changes)
├── .gitignore                                                                                (starter)
├── .prettierrc                   Prettier settings
├── eslint.config.js                                                                          (starter)
├── index.html                    Vite entry: preloads the two fonts, favicon, <div id="root"> (starter, changes)
├── package.json                  scripts and dependencies                                    (starter, changes)
├── playwright.config.ts          end-to-end, visual and accessibility runs; starts mock-server and Vite first
├── README.md                                                                                 (starter, changes)
├── tsconfig.json                                                                             (starter)
├── tsconfig.app.json             adds "strict": true                                         (starter, changes)
├── tsconfig.node.json                                                                        (starter)
├── vite.config.ts                router plugin, React, React Compiler, @/ alias, Vitest's `test` block   (starter, changes)
│
├── e2e/                          Playwright tests; see section 7
├── public/
│   ├── favicon.svg               replaced by mockup/assets/img/favicon.svg                   (starter, changes)
│   ├── robots.txt                allows everything except /account, /checkout, /cart and /design-system
│   └── fonts/                    Fraunces and Source Sans 3, variable, .woff2
└── src/                          see section 2
```

The mock API is not inside `store-front/`. It is `mock-server/` at the root of the repository, on `http://localhost:4000/api/v1`.

## 2. `src/` at a glance

```
src/
├── main.tsx                      renders <AppProviders /> and imports index.scss            (starter)
├── index.scss                    loads styles/fonts.css, _tokens.scss, _base.scss — nothing else (starter, changes)
├── routeTree.gen.ts              generated from routes/ by the router plugin; never edited   (starter)
│
├── config/                       start-up settings                        section 3
├── constants/                    shared constants                         section 3
├── types/                        shared data shapes                       section 3
├── lib/                          shared infrastructure                    section 3
├── hooks/                        generic hooks                            section 3
├── providers/                    app-wide React providers                 section 3
├── stores/                       app-wide client state                    section 3
├── styles/                       global CSS                               section 3
├── test/                         Vitest set-up                            section 7
│
├── routes/                       one file per URL                         section 4
├── components/                   reused on more than one page             section 5
└── features/                     one folder per area of the shop          section 6
```

Which folder may import which:

| Folder | May import from |
|---|---|
| `routes/` | `features/`, `components/`, and everything shared |
| `features/` | `components/`, other features through their `index.ts`, and everything shared |
| `components/ui/` | shared code only — never a feature |
| `components/commerce/`, `components/layout/` | `components/ui/`, a feature's hooks through its `index.ts`, and everything shared |
| shared code (`config`, `constants`, `types`, `lib`, `hooks`, `stores`) | each other only |

Nothing imports from `routes/`.

## 3. Shared code

```
config/
└── env.ts                        validates the VITE_ variables with Zod; exports `config`     (starter)

constants/
├── httpStatus.ts                                                                              (starter)
├── httpErrorMessages.ts                                                                       (starter)
├── storageKeys.ts                localStorage and sessionStorage keys: guest wishlist, checkout draft, consent, grid density, units
├── breakpoints.ts                720 · 1024, for the few places JavaScript needs them; mirrors the media queries in the .scss files
└── index.ts                      barrel                                                       (starter, changes)

types/                            shapes used by more than one folder. A shape one feature uses lives in that feature.
├── apiResponse.types.ts          ICursorPage<T> { results, nextCursor, total } · IApiError { code, message, fields? }   (starter, changes)
├── money.types.ts                IMoney { amount, currency } — an integer in minor units
├── product.types.ts              IProduct · IVariant · IProductImage · IProductSummary (the card)
├── cart.types.ts                 ICart · ICartLine · ITotals · IShippingMethod
├── address.types.ts              IAddress
├── customer.types.ts             ICustomer
├── order.types.ts                IOrder · IOrderStatus
└── index.ts                      barrel

lib/                              exported through index.ts
├── apiClient.ts                  the single Axios instance: cookies, CSRF header, readable errors   (starter, changes)
├── queryClient.ts                QueryClient defaults                                         (starter)
├── router.ts                     createRouter with context { queryClient }; type registration (starter, changes)
├── format.ts                     formatMoney · formatDate · formatDateRange · plural
├── seo.ts                        canonical URLs and JSON-LD builders: Product, BreadcrumbList, Organization
├── analytics.ts                  track(event, params); waits for consent; events from REQUIREMENTS §11
└── index.ts                      barrel                                                       (starter, changes)

hooks/                            generic hooks with no knowledge of the shop
├── useDebouncedValue.ts          search suggestions wait for typing to pause
├── useMediaQuery.ts              e.g. filters as a sidebar or a drawer at 1024px
├── useLocalStorage.ts            small preferences: grid density, inches or centimetres
└── index.ts                      barrel

providers/
└── AppProviders.tsx              QueryClientProvider + RouterProvider                         (starter)

stores/                           app-wide Zustand stores. A store one feature uses lives in that feature.
├── ui.store.ts                   which overlay is open (bag, menu, search), the toast queue; openCart(), toast()
└── consent.store.ts              cookie-consent choices, persisted; read by lib/analytics.ts

styles/
├── fonts.css                     @font-face for public/fonts; maps to --font-display and --font-sans
├── _tokens.scss                  from mockup/assets/css/tokens.css, as SCSS: the CSS custom properties
└── _base.scss                    from mockup/assets/css/base.css, as SCSS, with BEM names dropped (plan §4.3)
```

## 4. Routes

```
routes/
├── __root.tsx                          RootLayout, NotFound, ErrorScreen, <Toaster />, <CookieConsent />   (starter, changes)
├── design-system.tsx                   development builds only
│
├── _shop.tsx                           ShopLayout: announcement bar, header, footer, bag drawer, search
├── _shop/
│   ├── index.tsx
│   ├── shop/
│   │   ├── index.tsx
│   │   ├── sale.tsx                    a fixed segment, so it wins over $department
│   │   └── $department/
│   │       ├── index.tsx
│   │       └── $category.tsx
│   ├── search.tsx
│   ├── products/
│   │   └── $slug.tsx
│   ├── cart.tsx
│   ├── wishlist.tsx
│   ├── about.tsx
│   ├── help.tsx
│   ├── legal/
│   │   └── $page.tsx
│   ├── account.tsx                     AccountLayout; sends signed-out visitors to /login?redirect=
│   └── account/
│       ├── index.tsx
│       ├── orders/
│       │   ├── index.tsx
│       │   └── $orderNumber.tsx
│       ├── addresses.tsx
│       └── profile.tsx
│
├── _checkout.tsx                       CheckoutLayout: minimal header and footer, no navigation
├── _checkout/
│   ├── checkout/
│   │   ├── index.tsx
│   │   └── payment.tsx
│   └── order/
│       └── $orderNumber/
│           └── confirmed.tsx
│
├── _auth.tsx                           AuthLayout: the split sign-in frame
└── _auth/
    ├── login.tsx                       sends signed-in visitors to /account
    ├── forgot-password.tsx
    ├── reset-password.tsx
    └── verify-email.tsx
```

Every route file is thin: it declares the path, validates search params, loads data and guards access, then renders one page component from a feature.

| URL | Route file | Renders | Search params | Mockup |
|---|---|---|---|---|
| `/` | `_shop/index.tsx` | `HomePage` (home) | — | `index.html` |
| `/shop` | `_shop/shop/index.tsx` | `ListingPage` (catalog) | listing¹ | `shop.html` |
| `/shop/$department` | `_shop/shop/$department/index.tsx` | `ListingPage` | listing¹ | `shop.html?gender=women` |
| `/shop/$department/$category` | `_shop/shop/$department/$category.tsx` | `ListingPage` | listing¹ | `shop.html?gender=women&category=…` |
| `/shop/sale` | `_shop/shop/sale.tsx` | `ListingPage` | listing¹ | `shop.html?sale=1` |
| `/search` | `_shop/search.tsx` | `ListingPage` | listing¹ + `q` | `shop.html?q=wool` |
| `/products/$slug` | `_shop/products/$slug.tsx` | `ProductPage` (product) | `color` | `product.html` |
| `/cart` | `_shop/cart.tsx` | `CartPage` (cart) | — | `cart.html` |
| `/wishlist` | `_shop/wishlist.tsx` | `WishlistPage` (wishlist) | — | `wishlist.html` |
| `/about` | `_shop/about.tsx` | `AboutPage` (content) | — | `about.html` |
| `/help` | `_shop/help.tsx` | `HelpPage` (content) | — | `help.html` |
| `/legal/$page` | `_shop/legal/$page.tsx` | `LegalPage` (content) | — | not designed |
| `/account` | `_shop/account/index.tsx` | `AccountOverview` (account) | — | `account.html` |
| `/account/orders` | `_shop/account/orders/index.tsx` | `OrdersPage` | `page` | `account.html#orders` |
| `/account/orders/$orderNumber` | `_shop/account/orders/$orderNumber.tsx` | `OrderDetailPage` | — | not designed |
| `/account/addresses` | `_shop/account/addresses.tsx` | `AddressesPage` | — | `account.html#addresses` |
| `/account/profile` | `_shop/account/profile.tsx` | `ProfilePage` | — | `account.html#profile` |
| `/checkout` | `_checkout/checkout/index.tsx` | `CheckoutPage` (checkout) | — | `checkout.html` |
| `/checkout/payment` | `_checkout/checkout/payment.tsx` | `PaymentReturnPage` | `order`, `token` | `payment.html` |
| `/order/$orderNumber/confirmed` | `_checkout/order/$orderNumber/confirmed.tsx` | `ConfirmationPage` | `token` | `order-confirmation.html` |
| `/login` | `_auth/login.tsx` | `LoginPage` (auth) | `redirect` | `login.html` |
| `/forgot-password` | `_auth/forgot-password.tsx` | `ForgotPasswordPage` | — | `forgot-password.html` |
| `/reset-password` | `_auth/reset-password.tsx` | `ResetPasswordPage` | `token` | not designed |
| `/verify-email` | `_auth/verify-email.tsx` | `VerifyEmailPage` | `token` | not designed |
| `/design-system` | `design-system.tsx` | `DesignSystemPage` (design-system) | — | `design-system.html` |
| any other URL | `__root.tsx` | `NotFound` (content) | — | `404.html` |

¹ The five listing routes share one Zod schema, `listingSearchSchema` in `features/catalog`: `size`, `color`, `priceMin`, `priceMax`, `inStock`, `sort` and `page`, the number of "Load more" pages shown. The routes differ only in the fixed filters they pass to `ListingPage`: department, category, sale, or search term.

## 5. Components

Every component is a folder holding `Name.tsx`, `Name.scss`, `Name.test.tsx` and `index.ts`. Extra files are noted. Section numbers refer to [plan §5](IMPLEMENTATION_PLAN.md#5-component-inventory), which lists each component's props.

```
components/
├── ui/                           primitives with no knowledge of commerce
│   │
│   │  Foundations (§5.1)
│   ├── Icon/                     + icons.ts: the 65 drawings ported from mockup/assets/js/icons.js
│   ├── Logo/
│   ├── Container/
│   ├── Section/
│   ├── SectionHead/
│   ├── Heading/
│   ├── Eyebrow/
│   ├── Media/
│   ├── VisuallyHidden/
│   ├── SkipLink/
│   │
│   │  Actions (§5.2)
│   ├── Button/
│   ├── LinkArrow/
│   ├── IconButton/
│   │
│   │  Forms (§5.3)
│   ├── Field/
│   ├── Input/
│   ├── PasswordInput/
│   ├── Select/
│   ├── Textarea/
│   ├── InputWithButton/
│   ├── Check/                    Checkbox.tsx + Radio.tsx: both styled by .check
│   ├── Switch/
│   ├── QuantityStepper/
│   ├── FormGrid/
│   ├── PasswordStrength/
│   │
│   │  Selection and navigation (§5.4)
│   ├── SwatchGroup/
│   ├── SizeGroup/
│   ├── Chip/
│   ├── Segmented/
│   ├── OptionGroup/              OptionGroup.tsx + OptionCard.tsx
│   ├── Tabs/                     Radix Tabs, styled
│   ├── Accordion/                native <details>
│   ├── Breadcrumb/               also renders BreadcrumbList JSON-LD
│   ├── Pagination/
│   ├── Steps/
│   │
│   │  Display and feedback (§5.5)
│   ├── Badge/
│   ├── Status/
│   ├── StockNotice/
│   ├── Price/
│   ├── Rating/
│   ├── OrderTracker/
│   ├── Progress/
│   ├── Skeleton/
│   ├── Panel/
│   ├── Table/
│   ├── Divider/
│   ├── PayMarks/
│   ├── Alert/
│   ├── EmptyState/
│   ├── Tooltip/
│   ├── Toaster/                  renders the toast queue from stores/ui.store.ts
│   ├── Drawer/                   Radix Dialog
│   ├── Modal/                    Radix Dialog; a bottom sheet under 720px
│   └── index.ts                  barrel
│
├── commerce/                     shop pieces used on several pages (§5.6)
│   ├── ProductCard/
│   ├── ProductGrid/
│   ├── ProductRail/
│   ├── WishlistButton/           uses useWishlist()
│   ├── LineItem/
│   ├── Totals/
│   ├── PromoCode/                uses useCart()
│   ├── ShippingMeter/
│   ├── OrderSummary/
│   ├── ExpressPay/
│   └── index.ts                  barrel
│
└── layout/                       the frame around every page (§5.7)
    ├── ShopLayout/               used by routes/_shop.tsx
    ├── CheckoutLayout/           used by routes/_checkout.tsx
    ├── AnnouncementBar/
    ├── Header/
    ├── MobileNav/
    ├── SearchPanel/
    ├── CartDrawer/               uses useCart()
    ├── Footer/
    ├── NewsletterForm/
    ├── MinimalHeader/
    ├── MinimalFooter/
    ├── PageHead/
    ├── PageMeta/                 <title>, description, canonical, noindex, JSON-LD; no .scss
    ├── CookieConsent/            a bottom panel with two buttons (REQUIREMENTS §14)
    └── index.ts                  barrel
```

## 6. Features

Every feature has the same shape. Page sections are plain files in `components/`, each `.tsx` with a `.scss` beside it when it has styles; the page stylesheets in `mockup/assets/css/pages/` are split into these. A feature has a `.types.ts`, `.schemas.ts` or `.store.ts` only when it needs one. `index.ts` is the only file other folders import from.

### 6.1 `home/`

```
features/home/
├── components/
│   ├── HomePage.tsx              renders the sections GET /content/home returns, in order
│   ├── Hero.tsx                  .hero
│   ├── PressStrip.tsx            .press
│   ├── ProductSection.tsx        .home-head + ProductGrid: "Trending now", "Best selling"
│   ├── CollectionBanner.tsx      .banner
│   ├── Reviews.tsx               .voices
│   ├── PromoTiles.tsx            .tiles, .tile
│   └── WhyChooseUs.tsx           .why
├── home.api.ts                   getHome                → GET /content/home
├── home.query.ts                 homeQuery()
├── home.schemas.ts               homeSchema: one shape per section, chosen by `type`
├── home.types.ts                 IHomeSection
└── index.ts                      HomePage · homeQuery
```

### 6.2 `catalog/` — listing and search

```
features/catalog/
├── components/
│   ├── ListingPage.tsx           one page for /shop, /shop/$department[/$category], /shop/sale and /search
│   ├── SubcategoryChips.tsx      .subcats
│   ├── ListingToolbar.tsx        .toolbar: count, sort, grid density, the "Filters" button below 1024px
│   ├── FilterPanel.tsx           .filters: a sidebar on desktop, a Drawer below 1024px
│   ├── ActiveFilters.tsx         removable chips and "Clear filters"
│   ├── PromoTile.tsx             .promo-tile; hidden while filters are active
│   ├── LoadMore.tsx              "Showing 12 of 22" and the button
│   └── ListingEmpty.tsx          nothing matches: says why, offers "Clear filters"
├── catalog.api.ts                getListing             → GET /products
│                                 getCategories          → GET /categories
│                                 getSuggestions         → GET /search/suggest
├── catalog.query.ts              listingQuery() (infinite, for "Load more") · categoriesQuery()
│                                 useProducts() — the rails on home and product pages · useSuggestions()
├── catalog.schemas.ts            listingSearchSchema (the URL) · listingResponseSchema
├── catalog.types.ts              IListingFilters (department, category, sale, q) · IListingResponse · ICategory · IFacet
└── index.ts                      ListingPage · listingQuery · listingSearchSchema · useProducts · useSuggestions
```

### 6.3 `product/`

```
features/product/
├── components/
│   ├── ProductPage.tsx
│   ├── Gallery.tsx               .pdp__gallery
│   ├── ZoomModal.tsx             .modal--zoom
│   ├── BuyBox.tsx                price, SwatchGroup, SizeGroup, add to bag, WishlistButton
│   ├── FitScale.tsx              .fit-scale
│   ├── SizeGuideModal.tsx        .measure; inches or centimetres
│   ├── NotifyMeForm.tsx          sold-out size: "email me when it's back"
│   ├── ProductDetails.tsx        the accordions: details, care, delivery and returns
│   ├── CompleteTheLook.tsx       .pair
│   ├── Reviews.tsx               .reviews, .histogram, .review
│   ├── ReviewForm.tsx            .rate
│   └── StickyBuyBar.tsx          .buybar
├── product.api.ts                getProduct             → GET  /products/{slug}
│                                 getRelated             → GET  /products/{slug}/related
│                                 getReviews             → GET  /products/{slug}/reviews
│                                 createReview           → POST /products/{slug}/reviews
│                                 markHelpful            → POST /reviews/{id}/helpful
│                                 notifyWhenBack         → POST /products/{slug}/notify
│                                 getSizeGuide           → GET  /size-guides/{id}
├── product.query.ts              productQuery() · relatedQuery() · reviewsQuery() (infinite) · sizeGuideQuery()
│                                 useCreateReview() · useMarkHelpful() · useNotifyWhenBack()
├── product.schemas.ts            productSearchSchema ({ color }) · productSchema · reviewFormSchema · notifySchema
├── product.types.ts              IReview · IRatingSummary · ISizeGuide
└── index.ts                      ProductPage · productQuery · productSearchSchema
```

### 6.4 `cart/` — the bag

```
features/cart/
├── components/
│   ├── CartPage.tsx
│   ├── CartLine.tsx              .cart-line: size, quantity, remove, move to wishlist
│   ├── GiftAndNote.tsx           gift note and order note
│   ├── Reassurance.tsx
│   └── EmptyBag.tsx
├── cart.api.ts                   getCart                → GET    /cart
│                                 addLine                → POST   /cart/lines
│                                 updateLine             → PATCH  /cart/lines/{lineId}
│                                 removeLine             → DELETE /cart/lines/{lineId}
│                                 applyPromo             → POST   /cart/promo
│                                 removePromo            → DELETE /cart/promo
│                                 updateNotes            → PATCH  /cart
├── cart.query.ts                 cartKeys · cartQuery() · useCart() → { cart, add, update, remove, applyPromo, removePromo, updateNotes }
├── cart.schemas.ts               cartSchema · promoSchema · notesSchema
└── index.ts                      CartPage · cartQuery · useCart
```

### 6.5 `wishlist/`

```
features/wishlist/
├── components/
│   └── WishlistPage.tsx          ProductGrid of saved items; empty state
├── wishlist.api.ts               getWishlist            → GET    /me/wishlist
│                                 save                   → PUT    /me/wishlist/{slug}
│                                 remove                 → DELETE /me/wishlist/{slug}
│                                 merge                  → POST   /me/wishlist/merge
├── wishlist.query.ts             useWishlist(): the store for guests, the server once signed in — the same { items, has, toggle, count } either way
├── wishlist.store.ts             the guest wishlist: saved cards, persisted to localStorage
└── index.ts                      WishlistPage · useWishlist
```

### 6.6 `checkout/` — checkout, payment and confirmation

```
features/checkout/
├── components/
│   ├── CheckoutPage.tsx
│   ├── CheckoutStep.tsx          .co-step: open, or collapsed to a summary with "Edit"
│   ├── ContactAndDelivery.tsx    email, marketing opt-in, shipping address, billing if different
│   ├── ShippingMethods.tsx
│   ├── PaymentMethods.tsx        one OptionCard per available payment provider
│   ├── MobileSummaryBar.tsx
│   ├── PaymentReturnPage.tsx     /checkout/payment: polls the order status
│   ├── PaymentProcessing.tsx     .pay, .spinner, and the "still confirming" timeout (PAY-05)
│   ├── PaymentDeclined.tsx
│   ├── ConfirmationPage.tsx
│   ├── ConfirmationHeader.tsx    .confirm__*
│   └── CreateAccountPrompt.tsx   guests only
├── payments/
│   ├── payment.types.ts          the PaymentProvider interface (plan §6.3)
│   ├── card.ts                   the gateway's hosted card fields; confirms with the client secret
│   ├── paypal.ts                 redirect
│   ├── wallet.ts                 redirect, or the gateway's wallet sheet
│   ├── cod.ts                    cash on delivery: confirmed at once
│   └── index.ts                  every provider, filtered by GET /checkout/payment-methods
├── checkout.api.ts               setContact             → PUT  /checkout/contact
│                                 setAddress             → PUT  /checkout/address
│                                 getShippingMethods     → GET  /checkout/shipping-methods
│                                 setShippingMethod      → PUT  /checkout/shipping-method
│                                 getPaymentMethods      → GET  /checkout/payment-methods
│                                 completeCheckout       → POST /checkout/complete (Idempotency-Key header)
│                                 getOrderStatus         → GET  /orders/{number}/status
│                                 retryPayment           → POST /orders/{number}/retry-payment
├── checkout.query.ts             shippingMethodsQuery() · paymentMethodsQuery() · orderStatusQuery() (polls) · the mutations
├── checkout.schemas.ts           contactSchema · addressSchema · billingSchema · checkoutResultSchema
│                                 paymentReturnSearchSchema ({ order, token }) · confirmationSearchSchema ({ token })
├── checkout.store.ts             the form draft, saved to sessionStorage — never card details (CHK-07)
├── checkout.types.ts             ICheckoutResult · IPaymentMethod
└── index.ts                      CheckoutPage · PaymentReturnPage · ConfirmationPage · addressSchema · the search schemas
```

### 6.7 `account/`

```
features/account/
├── components/
│   ├── AccountLayout.tsx         AccountNav + <Outlet />
│   ├── AccountNav.tsx
│   ├── AccountOverview.tsx
│   ├── OrdersPage.tsx            paged list of OrderCard
│   ├── OrderCard.tsx             .order
│   ├── OrderDetailPage.tsx       the confirmation page's body inside the account frame, with OrderTracker
│   ├── ReturnRequestModal.tsx    choose lines and a reason
│   ├── AddressesPage.tsx
│   ├── AddressCard.tsx           .address
│   ├── AddressFormModal.tsx      the checkout address form in a Modal (REQUIREMENTS §14)
│   ├── ProfilePage.tsx
│   ├── ProfileForm.tsx           name, saved sizes
│   ├── ChangeEmailForm.tsx
│   ├── ChangePasswordForm.tsx
│   ├── Preferences.tsx           .prefs: email preferences
│   └── PrivacyActions.tsx        export my data; delete my account
├── account.api.ts                updateProfile          → PATCH  /me
│                                 changeEmail            → POST   /me/email
│                                 changePassword         → POST   /me/password
│                                 getAddresses           → GET    /me/addresses
│                                 addAddress             → POST   /me/addresses
│                                 updateAddress          → PATCH  /me/addresses/{id}
│                                 removeAddress          → DELETE /me/addresses/{id}
│                                 getOrders              → GET    /me/orders
│                                 getOrder               → GET    /me/orders/{number}
│                                 requestReturn          → POST   /me/orders/{number}/return
│                                 exportData             → POST   /me/export
│                                 deleteAccount          → DELETE /me
├── account.query.ts              ordersQuery() · orderQuery() · addressesQuery() · the mutations
├── account.schemas.ts            profileSchema · emailSchema · passwordSchema · returnSchema · ordersSearchSchema ({ page })
│                                 addresses reuse addressSchema from @/features/checkout
└── index.ts                      the six account pages · AccountLayout · the queries
```

### 6.8 `auth/` — signing in

```
features/auth/
├── components/
│   ├── AuthLayout.tsx            .auth: the split frame around every page in routes/_auth/
│   ├── LoginPage.tsx             Tabs: SignInForm · RegisterForm                              (starter, changes)
│   ├── SignInForm.tsx
│   ├── RegisterForm.tsx          with PasswordStrength
│   ├── ForgotPasswordPage.tsx
│   ├── ResetPasswordPage.tsx     two password fields and the strength meter (REQUIREMENTS §14)
│   └── VerifyEmailPage.tsx
├── auth.api.ts                   getCsrf                → GET  /auth/csrf                       (starter, changes)
│                                 getMe                  → GET  /me
│                                 login                  → POST /auth/login
│                                 register               → POST /auth/register
│                                 logout                 → POST /auth/logout
│                                 forgotPassword         → POST /auth/forgot-password
│                                 resetPassword          → POST /auth/reset-password
│                                 verifyEmail            → POST /auth/verify-email
│                                 resendVerification     → POST /auth/resend-verification
├── auth.query.ts                 customerQuery() · useCustomer() · useLogin() · useRegister() · useLogout()
│                                 useForgotPassword() · useResetPassword() · useVerifyEmail()     (starter, changes)
├── auth.schemas.ts               signInSchema · registerSchema · forgotPasswordSchema · resetPasswordSchema
│                                 loginSearchSchema ({ redirect }) · tokenSearchSchema ({ token })
├── auth.types.ts                 request bodies: ILoginBody · IRegisterBody · …              (starter, changes)
└── index.ts                      the pages · AuthLayout · customerQuery · useCustomer         (starter, changes)
```

There is no `auth.store.ts`: the session is an http-only cookie, and `useCustomer()` reads who is signed in from `GET /me`.

### 6.9 `content/` — content pages and site-wide settings

```
features/content/
├── components/
│   ├── AboutPage.tsx             /about, from GET /pages/story
│   ├── Stats.tsx
│   ├── Split.tsx
│   ├── MaterialCard.tsx
│   ├── RepairsBand.tsx
│   ├── StoreCard.tsx
│   ├── HelpPage.tsx              /help, from GET /pages/help
│   ├── HelpTopics.tsx
│   ├── Faq.tsx
│   ├── ContactForm.tsx
│   ├── LegalPage.tsx             /legal/$page: one long-form template (REQUIREMENTS §14)
│   ├── NotFound.tsx              .lost: the root route's not-found screen
│   └── ErrorScreen.tsx           the not-found layout with error copy (REQUIREMENTS §14)
├── content.api.ts                getNavigation          → GET  /navigation
│                                 getAnnouncement        → GET  /content/announcement
│                                 getPage                → GET  /pages/{slug}
│                                 getStoreConfig         → GET  /config
│                                 sendContact            → POST /contact
│                                 subscribe              → POST /newsletter
├── content.query.ts              navigationQuery() · announcementQuery() · pageQuery() · storeConfigQuery()
│                                 useSendContact() · useSubscribe()
├── content.schemas.ts            pageSchema · contactSchema · newsletterSchema
├── content.types.ts              INavigation · IContentPage · IStoreConfig
└── index.ts                      the pages · NotFound · ErrorScreen · the queries · useSubscribe
```

`storeConfigQuery()` holds the currency, the free-shipping threshold, supported countries and the gateway's publishable key. The header, footer, bag and checkout all read from this feature.

### 6.10 `design-system/`

```
features/design-system/
├── components/
│   ├── DesignSystemPage.tsx      the same sections as mockup/design-system.html
│   ├── ColorSection.tsx
│   ├── TypeSection.tsx
│   ├── SpacingSection.tsx
│   └── ComponentSection.tsx      one per group in plan §5, with every state
└── index.ts                      DesignSystemPage
```

## 7. Tests

Unit and component tests sit beside the file they test: `Button.test.tsx`, `format.test.ts`, `catalog.schemas.test.ts`.

```
src/test/
├── setup.ts                      Testing Library matchers; runs before every Vitest file
└── render.tsx                    renderWithProviders(): a fresh QueryClient and an in-memory router

e2e/
├── fixtures/
│   └── test.ts                   Playwright's `test`, extended: resets mock-server before each test (POST /__mock/reset)
├── flows/
│   ├── guest-purchase.spec.ts        REQUIREMENTS §5.1
│   ├── payment-declined.spec.ts      §5.2: a card ending 0002; every field still filled afterwards
│   ├── returning-customer.spec.ts    §5.3: bag and wishlist merge on sign-in
│   ├── browse-and-save.spec.ts       §5.4
│   ├── double-submit.spec.ts         one order however often "Pay" is pressed
│   └── listing-url.spec.ts           filters survive reload, sharing and Back
├── visual/
│   └── pages.spec.ts             each route at 390, 900 and 1440 px, compared with its mockup page
└── a11y/
    └── routes.spec.ts            axe on every route, and on every overlay while open
```

`playwright.config.ts` starts three servers before the tests: `mock-server` with `MOCK_PERSIST=off MOCK_DELAY=0`, the Vite dev server, and a static server for `../mockup`, which the visual tests compare against.

## 8. Starter files that go

The starter's example app is removed before the first feature is built.

| File | Why |
|---|---|
| `features/products/` | The starter's product list and form. The shop's products are in `catalog/` and `product/` |
| `features/home/components/Home.tsx` | Replaced by `HomePage.tsx` |
| `features/auth/auth.store.ts` | The session is a cookie; see 6.8 |
| `routes/_authenticated.tsx`, `routes/_authenticated/` | The starter's guarded pages. Only `/account` is guarded, by `routes/_shop/account.tsx` |
| `routes/login.tsx` | Moves to `routes/_auth/login.tsx` |
| `src/assets/react.svg`, `src/assets/vite.svg` | Template images |
| `public/icons.svg` | The Vite template's social-media icons. The shop's icons are in `components/ui/Icon/icons.ts` |
| `styles/_variables.scss` | The starter's demo colours. Colours and spacing are custom properties in `_tokens.scss`; the two breakpoints are written in each media query |

The other starter files that change are marked **(starter, changes)** above; [plan §4.4](IMPLEMENTATION_PLAN.md#44-changes-to-the-starter) says what changes in each.

## 9. Open points

- **`/verify-email` is not in REQUIREMENTS §4**, but the verification email needs a page to land on (API §2.1). The link that confirms a change of email address (`POST /me/email`) needs one too; it could reuse this page. Agree the URLs with the backend.
- **Guest order lookup** has an endpoint (`GET /orders/lookup`) but no screen and no URL.
- **The guest wishlist stores card snapshots**, because the API has no "cards for these slugs" endpoint. A price shown on a guest's wishlist can be out of date until they sign in. Either accept this, or add `GET /products?slug=…` to the API.
