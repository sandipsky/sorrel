# Requirements — clothing store

**Status:** Draft 1.0 · December 2026
**Companion files:** the clickable mockup in this repository (start at `design-system.html`) and [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md).

This document says what the store must do. The mockup shows what it looks like; where the two disagree, the mockup wins for appearance and this document wins for behaviour. "Sorrel" is a placeholder brand name used throughout.

Requirements carry an ID and a priority:

- **M — Must.** Needed to launch.
- **S — Should.** Planned for launch; can slip a few weeks without blocking it.
- **C — Could.** Designed for, built later.

---

## Contents

1. [Product summary](#1-product-summary)
2. [Scope](#2-scope)
3. [Who uses it](#3-who-uses-it)
4. [Sitemap and routes](#4-sitemap-and-routes)
5. [Core flows](#5-core-flows)
6. [Functional requirements](#6-functional-requirements) — global, home, PLP, product card, PDP, bag, checkout, order confirmation, sign-in, account, wishlist, search, content
7. [Payments](#7-payments)
8. [Data model](#8-data-model)
9. [API the frontend needs](#9-api-the-frontend-needs)
10. [Non-functional requirements](#10-non-functional-requirements)
11. [Analytics](#11-analytics)
12. [What the business must supply](#12-what-the-business-must-supply)
13. [Decisions needed](#13-decisions-needed)
14. [Screens not yet designed](#14-screens-not-yet-designed)
15. [Research behind the design](#15-research-behind-the-design)

---

## 1. Product summary

A direct-to-consumer online clothing store: women's, men's and accessories, roughly 20–500 products, each sold in colour and size variants. Customers browse, filter, buy as a guest or with an account, pay through a third-party gateway, and track their order.

**Goals**

1. A first-time visitor on a phone can go from landing page to paid order without creating an account and without getting stuck.
2. The shop looks and feels like a considered brand, not a template.
3. The codebase is a set of reusable React components that match the design system one-to-one, so new pages are assembled, not designed from scratch.

**How we'll know it works**

| Measure | Target at launch |
|---|---|
| Checkout completion (reached checkout → order placed) | Baseline in month one, then improve |
| Largest Contentful Paint, 75th percentile, mobile | ≤ 2.5 s |
| Accessibility | WCAG 2.2 AA, no critical issues in an axe scan of any page |
| Purchase flow end-to-end test | Passes on every deploy |

## 2. Scope

**In version 1**

- Storefront: home, product listing with filters, product detail, search
- Bag (drawer and page), promo codes, wishlist
- Guest and signed-in checkout; card, redirect wallets and cash on delivery through a pluggable payment layer
- Order confirmation and transactional email triggers
- Customer accounts: sign-in, registration, password reset, order history, addresses, profile
- Content pages: our story, help and contact, 404
- Responsive from 360px phones to wide desktop

**Later (designed for, not built in v1)**

- Journal / blog
- Self-service returns and exchanges
- Gift cards and store credit
- Back-in-stock notifications (the "Notify me" button is designed; the sending is later)
- Multi-currency and multi-language
- Store stock lookup and reserve-in-store
- Loyalty or referral programme

**Not part of this project**

- The admin back office (products, orders, stock). This comes from the commerce backend you choose — see [§13](#13-decisions-needed).
- Warehouse, courier and accounting integrations.
- Native mobile apps.

## 3. Who uses it

| Person | What they want | What that demands of the product |
|---|---|---|
| **First-time shopper**, usually on a phone, arriving from social or search on a product or category page | To judge quality and fit quickly, and to buy without commitment | Fast pages, real photography on models, clear size help, guest checkout, total cost shown early |
| **Returning customer** | To reorder, check an order, find something new | Saved addresses, order history, wishlist that syncs, remembered sizes |
| **Gift buyer** | To buy the right size for someone else and be able to return it | Size guide, gift option, visible returns policy |
| **Shop staff** (indirect) | Fewer "where is my order" and "what size am I" emails | Order tracking, size guide, FAQ, structured contact form |

## 4. Sitemap and routes

Routes are the recommended production URLs. The "Mockup" column is the file that shows the design.

| Route | Screen | Mockup | Sign-in |
|---|---|---|---|
| `/` | Home | `index.html` | — |
| `/shop` | All products | `shop.html` | — |
| `/shop/{department}` | e.g. `/shop/women` | `shop.html?gender=women` | — |
| `/shop/{department}/{category}` | e.g. `/shop/women/outerwear` | `shop.html?gender=women&category=Outerwear` | — |
| `/shop/sale` | Sale | `shop.html?sale=1` | — |
| `/search?q=` | Search results (same layout as listing) | `shop.html?q=wool` | — |
| `/products/{slug}` | Product detail | `product.html?id=…` | — |
| `/cart` | Bag page | `cart.html` | — |
| *(overlay)* | Bag drawer | any page `?open=cart` | — |
| `/checkout` | Checkout | `checkout.html` | — |
| `/checkout/payment` | Gateway return: processing / declined | `payment.html` | — |
| `/order/{id}/confirmed` | Order confirmation | `order-confirmation.html` | Order token or sign-in |
| `/login` | Sign in · Create account | `login.html` | — |
| `/forgot-password` | Request reset link | `forgot-password.html` | — |
| `/reset-password?token=` | Set a new password | *not designed* — see [§14](#14-screens-not-yet-designed) | — |
| `/account` | Account overview | `account.html` | Required |
| `/account/orders` · `/account/orders/{id}` | Order history · order detail | `account.html#orders` | Required |
| `/account/addresses` | Address book | `account.html#addresses` | Required |
| `/account/profile` | Profile, password, preferences | `account.html#profile` | Required |
| `/wishlist` | Wishlist | `wishlist.html` | — |
| `/about` | Our story | `about.html` | — |
| `/help` | Help and contact | `help.html` | — |
| `/legal/{page}` | Privacy, terms, returns policy, cookies | *not designed* | — |
| *(any unknown URL)* | Not found | `404.html` | — |

## 5. Core flows

### 5.1 Guest purchase (the one that must never break)

1. Lands on a product page (or home → listing → product).
2. Picks a colour and size. If no size is chosen, "Add to bag" asks for one instead of failing silently.
3. Adds to bag. The bag drawer opens showing the item, the subtotal and progress toward free shipping.
4. Goes to checkout from the drawer. **No sign-in wall.**
5. Step 1: email and delivery address. Step 2: shipping method. Step 3: payment. The order total — including shipping and tax — is visible the whole time.
6. Pays. If the bank asks for verification, the gateway handles it and returns the customer to the store.
7. Sees the confirmation page with an order number, and gets an email receipt.
8. Is offered, once, the chance to save their details by choosing a password.

### 5.2 Payment fails

1. The gateway declines the payment.
2. The customer returns to the payment step with everything they entered still there (except card details), the bag intact, and a message that says **they have not been charged** and what to try.
3. They retry with the same or a different method. No duplicate order is created.

### 5.3 Returning customer

1. Signs in (from the header, or from the link at the top of checkout).
2. A guest bag and wishlist merge into the account's.
3. At checkout, the default address is pre-filled; they confirm shipping and pay.
4. Later, they open the account to track the order.

### 5.4 Browse and save

1. Opens a category, narrows it with filters, changes the sort. The URL updates so the view can be shared or bookmarked.
2. Taps the heart on products of interest. They're saved to the wishlist without signing in.
3. Returns later; the wishlist is still there, and moves an item to the bag.

## 6. Functional requirements

### 6.1 Global

| ID | Requirement | P |
|---|---|---|
| GLB-01 | Every shop page has the header: wordmark on the left (links home), primary navigation in the centre (Shop, Women, Men, Accessories, Our story), search, account, wishlist with count, bag with count. The header stays visible while scrolling. | M |
| GLB-02 | Primary navigation links go straight to their listing; there is no dropdown or mega menu on desktop. Sub-categories are reached from the listing page's category chips and filters, and from the expandable groups in the mobile menu. | M |
| GLB-03 | At 1024px and below, navigation moves into a left-hand drawer with expandable groups, plus sign-in, wishlist, help and store links. | M |
| GLB-04 | An announcement bar above the header rotates up to three short messages. Content is editable without a code change. | M |
| GLB-05 | The footer has newsletter sign-up, four link columns, accepted payment marks, locale, social links and legal links. | M |
| GLB-06 | Checkout, payment and sign-in pages use a minimal header (wordmark, one way back, a "secure" indicator) and no site navigation. | M |
| GLB-07 | Every overlay (drawer, modal, search) traps keyboard focus, closes on Escape and on clicking the backdrop, stops the page behind it scrolling, and returns focus to the control that opened it. | M |
| GLB-08 | Non-blocking confirmations ("Saved to wishlist", "Code applied") appear as a toast for about 3 seconds and are announced to screen readers. Errors are never shown only as a toast. | M |
| GLB-09 | Bag and wishlist counts in the header update immediately after any change, on any page. | M |
| GLB-10 | Newsletter sign-up validates the email, shows success in place, and records consent with a timestamp. | S |
| GLB-11 | A cookie-consent control gates analytics and marketing scripts where the law requires it. | S |
| GLB-12 | Currency and language switchers work. In v1 they display the single supported locale. | C |

### 6.2 Home

| ID | Requirement | P |
|---|---|---|
| HOME-01 | Sections, in order: hero photograph with headline and one call to action, press strip, trending products, best-selling products, collection banner, customer reviews, two promotional tiles, service promises ("Why choose us"). | M |
| HOME-02 | Every image, headline, link and product selection on the page is editable content, not code. | M |
| HOME-03 | Trending and best-selling each show four products chosen by merchandising rules (newest, most sold), with a link to the full listing. | M |
| HOME-04 | Hero, banner and tile photographs carry a dark gradient behind their text so headlines keep at least 4.5:1 contrast whatever image is uploaded. | M |
| HOME-05 | The hero image is prioritised for loading; everything below the first screen loads lazily. | M |
| HOME-06 | Press strip logos are supplied artwork with permission from each publication; hide the strip if there are fewer than four. | C |

### 6.3 PLP

The product listing page (PLP) serves `/shop`, departments, categories, sale and search results.

| ID | Requirement | P |
|---|---|---|
| PLP-01 | **The URL is the source of truth** for department, category, filters, sort and how many products are loaded. Reloading, sharing or pressing Back restores exactly the same view. | M |
| PLP-02 | The page header shows a breadcrumb, the category title, the number of products and a short description. | M |
| PLP-03 | A row of sub-category chips with counts sits under the title. One is always active. | M |
| PLP-04 | A toolbar, sticky under the header, holds: the filter toggle with the number of active filters, the result count, the sort control, and (desktop only) a grid-density switch of 2, 3 or 4 columns. | M |
| PLP-05 | Sort options: Featured (default), Newest, Price low to high, Price high to low, Top rated. | M |
| PLP-06 | Filters: Department, Size (letter sizes XS–XL), Price band, On sale, Hide sold out. No colour or waist-size filter. Choices within one filter combine as OR; different filters combine as AND. | M |
| PLP-07 | Each filter option shows how many products it would return. Options that would return none are disabled, not hidden. | S |
| PLP-08 | Active filters are listed as removable chips with a "Clear all" control. | M |
| PLP-09 | On desktop, filters sit in a sidebar and apply as soon as they're changed. At 1024px and below they open in a drawer with a "Show *n* pieces" button that updates live. | M |
| PLP-10 | Products load 12 at a time. "Load more" shows progress ("Showing 12 of 22") and appends without moving the reader. Returning from a product page restores scroll position. | M |
| PLP-11 | While products load, skeleton cards hold the layout. | M |
| PLP-12 | When filters return nothing, an empty state explains why and offers "Clear filters". | M |
| PLP-13 | One editorial promo tile may be placed inside the grid. It is hidden when filters are active. | S |
| PLP-14 | Sold-out products stay listed, marked as such, unless "Hide sold out" is on. | M |
| PLP-15 | Search results use this page with the query in the title, e.g. “Results for ‘wool’”. | M |
| PLP-16 | Each listing has a unique title, meta description and canonical URL, present in the HTML that crawlers receive (pre-rendered — see NFR-02). Filtered and sorted variations canonicalise to the unfiltered category. | M |

### 6.4 Product card

Used on the home page, listings, search, wishlist, bag cross-sells and "related" rails.

| ID | Requirement | P |
|---|---|---|
| CARD-01 | Shows a 4:5 image, product name, price, category and number of colours, and up to four colour dots. | M |
| CARD-02 | At most one badge, chosen in this order: Sold out, Sale (as a percentage), Low stock, New, Bestseller. | M |
| CARD-03 | A sale price shows the original struck through and the current price in the accent colour, with "Was" / "Now" available to screen readers. | M |
| CARD-04 | A heart toggles the wishlist. It is always visible on touch devices and when active; on desktop it appears on hover or focus. | M |
| CARD-05 | On devices with a pointer, hovering swaps to a second image and reveals quick-add: a row of sizes. Clicking an available size adds that variant and opens the bag. Unavailable sizes are disabled. | S |
| CARD-06 | One-size products show a single "Add to bag" button in quick-add. Sold-out products show "Notify me" instead. | S |
| CARD-07 | The whole image and the name link to the product page. The card is one tab stop for the link, plus one each for the heart and quick-add. | M |

### 6.5 PDP

The product detail page.

| ID | Requirement | P |
|---|---|---|
| PDP-01 | A gallery of at least four images: a main image, thumbnails, previous/next buttons and a position counter. Touch devices can swipe. At least one image shows the garment worn. | M |
| PDP-02 | Clicking the main image or the expand button opens a zoomed view in a modal. | S |
| PDP-03 | The buy box shows category, average rating with review count (linking to reviews), name, price, and a two-to-three sentence description. | M |
| PDP-04 | Colour is chosen from swatches. The selected colour's name is always written out. Changing colour changes the gallery and is reflected in the URL. | M |
| PDP-05 | Size is chosen from tiles. Sold-out sizes are visibly struck through and cannot be selected. | M |
| PDP-06 | A **size guide link sits beside the size selector**. A one-line fit note ("Runs slightly large…") and the model's height and size sit directly beneath it. | M |
| PDP-07 | Pressing "Add to bag" with no size selected highlights the selector and asks for a size. It does not add a default. | M |
| PDP-08 | "Add to bag" shows the price, shows a loading state while the request is in flight, then opens the bag drawer. | M |
| PDP-09 | A wishlist toggle sits next to "Add to bag". | M |
| PDP-10 | Under the button: estimated delivery dates, the returns promise and store availability. | M |
| PDP-11 | When a variant has three or fewer in stock, a low-stock notice names the size. No invented urgency. | S |
| PDP-12 | A fully sold-out product replaces "Add to bag" with "Notify me" and an email field. | S |
| PDP-13 | Accordions: Details and materials (open by default), Size and fit, Care, Shipping and returns. | M |
| PDP-14 | The size guide opens in a modal with three tabs — size chart, how to measure, international conversions — an inches/centimetres switch, and a link to contact support. | M |
| PDP-15 | "Complete the look" shows up to three complementary products that can be added without leaving the page. | S |
| PDP-16 | Reviews: average score, a rating histogram, a fit scale (runs small ↔ runs large), sortable reviews each showing the size bought and how it fit, and "helpful" voting. | S |
| PDP-17 | Customers can write a review: star rating, fit, title, text, size bought. Reviews are moderated before they appear. | C |
| PDP-18 | "You may also like" shows four related products, preferring the same category. | M |
| PDP-19 | When the main "Add to bag" button scrolls out of view, a compact bar with the product name, price, selected options and the button stays fixed to the screen edge. | M |
| PDP-20 | The page has Product structured data (name, images, price, availability, rating), Open Graph tags and a canonical URL, present in the HTML that crawlers and link-preview bots receive (pre-rendered — see NFR-02). | M |
| PDP-21 | A product that no longer exists returns a real 404. A product that is discontinued but was once live explains so and suggests alternatives. | S |

### 6.6 Bag

| ID | Requirement | P |
|---|---|---|
| CART-01 | Adding to the bag from anywhere opens the bag drawer. | M |
| CART-02 | The drawer shows a free-shipping progress meter, each line (image, name, colour, size, quantity stepper, line price, remove), one suggested add-on, the subtotal, a checkout button and a link to the full bag page. | M |
| CART-03 | The bag page additionally offers: move to wishlist, a stock note per line, a gift option, an order note, the promo-code field, a full cost summary, express-pay buttons, reassurance points and a "goes well with" rail. | M |
| CART-04 | Quantity runs from 1 to 10 or the available stock, whichever is lower. Adding a variant already in the bag increases its quantity. | M |
| CART-05 | A guest's bag persists for at least 30 days on the same device. | M |
| CART-06 | On sign-in, the guest bag merges into the account's bag; duplicate variants add their quantities, capped by CART-04. | M |
| CART-07 | Totals — subtotal, discount, shipping, tax, total — are **calculated by the server**. The interface may show an optimistic update but always reconciles with the server's answer. | M |
| CART-08 | If a price changed or an item sold out since it was added, the bag page says so on that line before checkout. | M |
| CART-09 | One promo code at a time. A valid code shows the code and saving with a "Remove" control. An invalid or expired code shows an inline error on the field. | M |
| CART-10 | The cost summary labels tax and shipping as estimates until an address is known. | M |
| CART-11 | An empty bag shows an empty state with a link to new arrivals, and hides the meter and checkout button. | M |
| CART-12 | Visiting `/checkout` with an empty bag redirects to the bag page. | M |

### 6.7 Checkout

| ID | Requirement | P |
|---|---|---|
| CHK-01 | **Guest checkout is the default.** Nobody is asked to sign in or register before paying. A "Have an account? Sign in" link is offered next to the email field. | M |
| CHK-02 | One page with three steps that open in order: (1) Contact and delivery, (2) Shipping method, (3) Payment. A finished step collapses to a one-line summary with "Edit". | M |
| CHK-03 | A progress indicator shows Bag → Details → Shipping → Payment, with completed steps ticked. | M |
| CHK-04 | Step 1 fields: email; marketing opt-in (unticked by default); country; first name; last name; address; apartment (optional); city; state/region; postcode; phone (optional, with the reason it's asked). | M |
| CHK-05 | Required is the default; only optional fields are labelled. | M |
| CHK-06 | Fields validate when the customer leaves them, not while typing. Errors appear under the field, say how to fix the problem, and are tied to the field for screen readers. On submit, focus moves to the first field with an error. | M |
| CHK-07 | Nothing the customer typed is ever cleared by an error or by going back a step. A page refresh restores everything except card details. | M |
| CHK-08 | Every field declares the right `autocomplete` token, input type and `inputmode` so browsers and phones can fill it in. | M |
| CHK-09 | Address lookup suggests full addresses as the customer types. | S |
| CHK-10 | Step 2 lists each shipping method with its price and an estimated delivery date range. Standard shipping is free above the threshold. Changing method updates the total immediately. | M |
| CHK-11 | Step 3 offers: credit/debit card, PayPal, a local wallet or bank option, and cash on delivery where available. Choosing a method reveals its fields or an explanation of what happens next. | M |
| CHK-12 | "Billing address is the same as delivery" is ticked by default. Unticking it reveals a billing address form. | M |
| CHK-13 | The order summary — lines, promo code, subtotal, discount, shipping, tax, total with currency — stays visible beside the form on desktop. On mobile it collapses under a bar that always shows the total. | M |
| CHK-14 | The final button names the action and the amount: "Pay $150.72", "Continue to PayPal · $150.72", "Place order · $153.72". | M |
| CHK-15 | Pressing the final button disables it and shows progress. A second press, a refresh or a double submit must not create a second order or a second charge. | M |
| CHK-16 | A line of text beside the final button links to the terms of sale and privacy policy. No separate tick-box unless the law requires one. | M |
| CHK-17 | Express-checkout buttons (PayPal, Apple Pay, Google Pay) appear above the form, shown only where the device and gateway support them. | S |
| CHK-18 | A signed-in customer sees their default address pre-filled and can choose another saved address or add a new one. | M |
| CHK-19 | Stock and prices are re-checked when the order is placed. If something changed, the customer is told what, and nothing is charged. | M |

### 6.8 Order confirmation

| ID | Requirement | P |
|---|---|---|
| ORD-01 | Shows the order number, the email the receipt went to, a status tracker, the delivery estimate, every line, delivery and billing addresses, shipping method, payment method (brand and last four digits only) and the full cost breakdown. | M |
| ORD-02 | The page survives a refresh and can be reopened from the link in the confirmation email. | M |
| ORD-03 | A guest is offered account creation by choosing a password only — everything else is already known. | S |
| ORD-04 | "Print or save receipt" produces a clean printed page. | S |
| ORD-05 | A confirmation email is sent as soon as payment is confirmed. A shipping email with tracking follows on dispatch. | M |
| ORD-06 | Order statuses shown to customers: Confirmed, Packed, On its way, Delivered — plus Cancelled and Refunded. | M |

### 6.9 Sign-in and registration

| ID | Requirement | P |
|---|---|---|
| AUTH-01 | Sign in with email and password. A show/hide control reveals the password. "Keep me signed in" extends the session. | M |
| AUTH-02 | A failed sign-in gives one message that doesn't reveal whether the email exists. Repeated failures are rate-limited. | M |
| AUTH-03 | Registration asks for first name, email and password, with an unticked marketing opt-in. A strength meter and the password rules are visible while typing. | M |
| AUTH-04 | Password reset: request a link by email. The response is identical whether or not the account exists. The link expires after 30 minutes and works once. | M |
| AUTH-05 | After signing in, the customer returns to where they were — including mid-checkout. | M |
| AUTH-06 | "Continue with Google" and "Continue with Apple". | S |
| AUTH-07 | The sign-in page always offers "Check out as guest". | M |
| AUTH-08 | New accounts confirm their email address. Unconfirmed accounts can still buy. | S |

### 6.10 Account

| ID | Requirement | P |
|---|---|---|
| ACC-01 | Overview: a greeting, the latest order with its tracker, default address, saved payment method (brand and last four), and saved sizes. | M |
| ACC-02 | Orders: every order, newest first, with number, date, status, item thumbnails and total. Opening one shows the full detail as in ORD-01. | M |
| ACC-03 | An order that has shipped links to the courier's tracking page. | M |
| ACC-04 | Addresses: add, edit, delete, and choose a default. | M |
| ACC-05 | Profile: change name and email; change password (current password required); save usual sizes; switch email preferences on and off. | M |
| ACC-06 | Order confirmations and delivery updates cannot be switched off; marketing can. | M |
| ACC-07 | Sign out, available from every account page. | M |
| ACC-08 | "Buy again" and "Start a return" on an order. | C |
| ACC-09 | Delete my account and data. | S |

### 6.11 Wishlist

| ID | Requirement | P |
|---|---|---|
| WISH-01 | Any product can be saved or unsaved from its card or its page with one tap, signed in or not. | M |
| WISH-02 | A guest's wishlist is kept on the device and merges into the account on sign-in. | M |
| WISH-03 | The wishlist page shows saved products with "Add to bag" (for the first available size, named on the button) and "Remove". Sold-out products offer "Notify me". | M |
| WISH-04 | An empty wishlist shows an empty state with a route back into the shop. | M |
| WISH-05 | Share a wishlist by link. | C |

### 6.12 Search

| ID | Requirement | P |
|---|---|---|
| SRCH-01 | Search opens as a panel from the header with the cursor already in the field. | M |
| SRCH-02 | Before typing, it shows trending searches and popular products. | S |
| SRCH-03 | After two characters, up to four matching products appear, updated as the customer types (debounced by about 200ms). | M |
| SRCH-04 | Enter, or "View all", goes to the full results page. | M |
| SRCH-05 | No matches shows an empty state suggesting broader terms. | M |
| SRCH-06 | Search tolerates plurals and small typos, and matches on name, category, colour and material. | S |

### 6.13 Content pages

| ID | Requirement | P |
|---|---|---|
| CNT-01 | Our story: brand statement, figures, how we work, materials, repairs, stores. All copy and images editable. | M |
| CNT-02 | Help: topic shortcuts, FAQ grouped by topic in accordions, three contact channels, and a contact form (name, email, topic, optional order number, message). | M |
| CNT-03 | The contact form validates like checkout (CHK-06), confirms in place, and reaches the support inbox with the topic in the subject. | M |
| CNT-04 | Not found: a friendly explanation, four recovery links, search, and bestsellers. Returns HTTP 404. | M |
| CNT-05 | Legal pages: privacy, terms of sale, returns policy, cookies. | M |

## 7. Payments

The store never handles card numbers. Payment is delegated to a gateway; the store's job is to start a payment, hand the customer over, and react correctly to the result.

### 7.1 What the mockup shows, and what you actually build

| Mockup screen | In production |
|---|---|
| Card fields in checkout step 3 | **Gateway-hosted fields** (an iframe or SDK component) styled to match `.input`. The raw inputs in the mockup show the layout only. |
| `payment.html` → "Verify it’s you" with a six-digit code | **Rendered by the customer's bank** through the gateway (3-D Secure). You don't build it. The mockup includes it so the whole journey can be reviewed. |
| `payment.html?state=redirect` → "Taking you to your payment provider" | Yours. Shown briefly before a redirect to PayPal or a wallet. |
| `payment.html?state=processing` → "Confirming your payment…" | Yours. Shown when the customer returns from the gateway, while the server confirms the result. |
| `payment.html?state=declined` → "That payment didn’t go through" | Yours. See PAY-06. |

### 7.2 Requirements

| ID | Requirement | P |
|---|---|---|
| PAY-01 | Payment methods sit behind one interface so a gateway can be added or swapped without touching checkout screens. | M |
| PAY-02 | Card details are entered into gateway-hosted fields. No card number, expiry or security code reaches the store's servers or logs. | M |
| PAY-03 | The order is created as *pending payment* before the customer is handed to the gateway, so there is always a record to reconcile against. | M |
| PAY-04 | **The gateway's server-to-server notification (webhook) is the source of truth** for whether a payment succeeded. The browser returning to the site is only a hint, because customers close tabs. | M |
| PAY-05 | The return page shows "processing" and polls the order status. It moves to confirmation when the order is confirmed, to "declined" when it fails, and after about 30 seconds to "we're still confirming — we'll email you" rather than spinning forever. | M |
| PAY-06 | A declined payment returns the customer to the payment step with: a clear statement that they haven't been charged, a plain reason if the gateway gives one, the bag and all entered details intact, and the option to retry or switch method. | M |
| PAY-07 | Every attempt to pay for an order carries an idempotency key. Retrying a failed request, double-clicking or refreshing can never charge twice. | M |
| PAY-08 | Strong customer authentication (3-D Secure) is supported wherever the card issuer requires it. | M |
| PAY-09 | Cash on delivery, where offered, places the order as confirmed-unpaid, adds the handling fee as its own line, and can be limited by region and order value. | S |
| PAY-10 | Refunds are issued from the back office and reflected in the order's status and by email. The storefront does not initiate refunds. | M |
| PAY-11 | A signed-in customer can save a card for next time. Only the gateway's token, the brand and the last four digits are stored. | C |
| PAY-12 | The payment marks displayed match the methods actually enabled. | M |

### 7.3 States a payment can be in

```
                 ┌──────────── customer abandons ────────────┐
                 ▼                                            │
 created ──► pending_payment ──► requires_action ──► processing ──► paid ──► (refunded)
                 │                    (3-D Secure,        │
                 │                     redirect)          ├──► failed  ──► retry → pending_payment
                 └──► expired (after 60 min, stock released)
```

An order becomes visible to the customer as "Confirmed" only on `paid` (or on placement, for cash on delivery).

## 8. Data model

The mock catalogue in `assets/js/data.js` is a simplified version of this: it lists colours, sizes and sold-out sizes on the product instead of modelling each variant. Production needs variants, because stock and sometimes price belong to a specific colour-and-size combination.

Money is always an integer in the currency's smallest unit (cents), with the currency code alongside. Never floats.

```ts
type Money = { amount: number; currency: string };        // 18900 + "USD" = $189.00

interface Product {
  id: string;
  slug: string;                    // "waxed-field-jacket" — used in the URL
  name: string;
  description: string;             // short, for the buy box
  department: 'women' | 'men' | 'unisex';
  category: { id: string; name: string; slug: string };
  badge?: 'new' | 'bestseller';    // "sale", "low stock", "sold out" are derived, not stored
  options: {
    colors: { id: string; name: string; hex: string }[];
    sizes: string[];               // display order matters: XS, S, M … or 28, 30, 32 …
  };
  variants: Variant[];
  images: ProductImage[];
  details: {
    materials: string[];           // bullet points
    fit: string;                   // "Runs slightly large…"
    fitScale?: number;             // -1 (runs small) … 0 (true) … +1 (runs large)
    care: string[];
    origin: string;
    styleNumber: string;
    modelNote?: string;            // "Model is 5'9" and wears a S"
  };
  sizeGuideId?: string;
  rating: { average: number; count: number };
  relatedIds: string[];
  seo: { title: string; description: string };
  publishedAt: string;             // ISO date — drives "Newest" and the "New" badge
}

interface Variant {
  id: string;
  sku: string;
  colorId: string;
  size: string;
  price: Money;
  compareAtPrice?: Money;          // present = on sale
  stock: number;                   // 0 = sold out; ≤ 3 = low stock
}

interface ProductImage {
  url: string;                     // base URL; the image CDN adds width/format
  alt: string;
  colorId?: string;                // which colour this image belongs to
  width: number;
  height: number;
}

interface Cart {
  id: string;
  lines: CartLine[];
  promoCode?: string;
  giftNote?: string;
  orderNote?: string;
  totals: Totals;
  updatedAt: string;
}

interface CartLine {
  id: string;
  variantId: string;
  productId: string;
  productSlug: string;
  name: string;
  colorName: string;
  size: string;
  image: ProductImage;
  quantity: number;
  unitPrice: Money;
  compareAtPrice?: Money;
  lineTotal: Money;
  maxQuantity: number;             // min(10, stock)
  notice?: 'price_changed' | 'low_stock' | 'sold_out';
}

interface Totals {
  subtotal: Money;
  discount: Money;
  shipping: Money | null;          // null until a method is chosen
  tax: Money;
  taxIsEstimate: boolean;
  fees: { label: string; amount: Money }[];   // e.g. cash-on-delivery handling
  total: Money;
  itemCount: number;
  freeShippingRemaining: Money;    // drives the shipping meter; 0 = unlocked
}

interface ShippingMethod {
  id: string;                      // "standard" | "express" | "pickup"
  name: string;
  description: string;             // "Arrives Tue 9 – Thu 11 Dec · Tracked"
  price: Money;
  estimatedDelivery: { from: string; to: string };
}

interface Address {
  id?: string;
  firstName: string;
  lastName: string;
  line1: string;
  line2?: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;                 // ISO 3166-1 alpha-2
  phone?: string;
  isDefault?: boolean;
}

interface Customer {
  id: string;
  email: string;
  emailVerified: boolean;
  firstName: string;
  lastName: string;
  addresses: Address[];
  sizes?: { tops?: string; bottoms?: string };
  preferences: { newCollections: boolean; restockAlerts: boolean };
  createdAt: string;
}

type OrderStatus =
  | 'pending_payment' | 'confirmed' | 'packed' | 'shipped'
  | 'delivered' | 'cancelled' | 'refunded';

interface Order {
  id: string;
  number: string;                  // "SR-48213" — what the customer sees
  status: OrderStatus;
  email: string;
  customerId?: string;             // absent for guest orders
  lines: CartLine[];               // a snapshot — never re-read from the live catalogue
  shippingAddress: Address;
  billingAddress: Address;
  shippingMethod: ShippingMethod;
  payment: {
    method: 'card' | 'paypal' | 'wallet' | 'cod';
    status: 'pending' | 'requires_action' | 'processing' | 'paid' | 'failed' | 'refunded';
    brand?: string;                // "visa"
    last4?: string;
    gatewayReference: string;
  };
  totals: Totals;
  tracking?: { carrier: string; number: string; url: string };
  timeline: { status: OrderStatus; at: string; note?: string }[];
  placedAt: string;
}

interface Review {
  id: string;
  productId: string;
  rating: 1 | 2 | 3 | 4 | 5;
  title: string;
  body: string;
  author: string;                  // first name + initial
  verifiedBuyer: boolean;
  sizeBought?: string;
  fit?: 'small' | 'true' | 'large';
  helpfulCount: number;
  createdAt: string;
}

interface ListingResponse {       // what the PLP receives
  products: ProductSummary[];     // the fields a card needs — not the full product
  total: number;
  facets: {
    key: 'department' | 'size' | 'color' | 'price';
    options: { value: string; label: string; count: number }[];
  }[];
  nextCursor?: string;
}
```

## 9. API the frontend needs

The frontend talks to a thin commerce layer with these operations. Which backend sits behind it is an open decision ([§13](#13-decisions-needed)); the names below are illustrative REST, and map just as well to GraphQL.

| Area | Operation | Notes |
|---|---|---|
| Catalogue | `GET /products?department=&category=&size=&color=&price=&sale=&inStock=&q=&sort=&cursor=` | Returns `ListingResponse` |
| | `GET /products/{slug}` | Full product with variants and stock |
| | `GET /products/{slug}/reviews?sort=&cursor=` | |
| | `GET /products/{slug}/related` | |
| | `GET /search/suggest?q=` | Up to four `ProductSummary` |
| | `GET /navigation` · `GET /content/{key}` | Menus, announcement bar, home page sections |
| Bag | `POST /cart` · `GET /cart` | Bag identified by an http-only cookie |
| | `POST /cart/lines` · `PATCH /cart/lines/{id}` · `DELETE /cart/lines/{id}` | Each returns the whole updated bag with totals |
| | `POST /cart/promo` · `DELETE /cart/promo` | |
| Checkout | `PUT /checkout/contact` · `PUT /checkout/address` | |
| | `GET /checkout/shipping-methods` · `PUT /checkout/shipping-method` | Methods depend on address and bag |
| | `POST /checkout/complete` | Idempotency key required. Returns an order and what the gateway needs next |
| | `GET /orders/{id}/status?token=` | Polled by the payment return page |
| Payment | `POST /webhooks/{gateway}` | Server to server; not called by the browser |
| Auth | `POST /auth/login` · `POST /auth/register` · `POST /auth/logout` | Session in an http-only, secure, same-site cookie |
| | `POST /auth/forgot-password` · `POST /auth/reset-password` | |
| Account | `GET /me` · `PATCH /me` · `POST /me/password` | |
| | `GET/POST/PATCH/DELETE /me/addresses` | |
| | `GET /me/orders` · `GET /me/orders/{id}` | |
| Wishlist | `GET /me/wishlist` · `PUT /me/wishlist/{productId}` · `DELETE /me/wishlist/{productId}` | Guests keep theirs on the device |
| Other | `POST /newsletter` · `POST /contact` · `POST /products/{slug}/notify` | |

Every error response has the same shape — `{ code, message, field? }` — so forms can attach a message to the right field.

## 10. Non-functional requirements

### Performance

| ID | Requirement |
|---|---|
| NFR-01 | Core Web Vitals at the 75th percentile on mobile: LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1. |
| NFR-02 | The storefront is a client-rendered React app. Home, listing, product and content pages are additionally pre-rendered to HTML — at build time or by the host for crawlers — so search engines and link-preview bots get content, title and Open Graph tags without running JavaScript. |
| NFR-03 | Images are served in a modern format at the size they're displayed, with `width` and `height` set so nothing shifts. Only the first screen's images load eagerly. |
| NFR-04 | Fonts are self-hosted, subset, preloaded, and use `font-display: swap`. Two families, variable files. |
| NFR-05 | JavaScript for a route is loaded with that route. Checkout and account code is not in the home page bundle. |

### Accessibility

| ID | Requirement |
|---|---|
| NFR-06 | WCAG 2.2 level AA. |
| NFR-07 | Everything works with a keyboard alone, with a visible focus indicator (2px ink outline, 3px offset). |
| NFR-08 | Text contrast is at least 4.5:1; the pairs approved for use are listed, with measured ratios, on the design system page. |
| NFR-09 | Form fields have visible labels; errors are linked to their field and announced. |
| NFR-10 | Colour is never the only signal: swatches are named, statuses have words, errors have icons. |
| NFR-11 | Motion respects `prefers-reduced-motion`. |
| NFR-12 | Touch targets are at least 44×44px, except inline text links. |

### Security and privacy

| ID | Requirement |
|---|---|
| NFR-13 | HTTPS everywhere, with HSTS. |
| NFR-14 | Card data never touches store servers (see PAY-02). This keeps PCI DSS obligations at the lightest self-assessment level — confirm the exact level with your gateway. |
| NFR-15 | Sessions use http-only, secure, same-site cookies. No tokens in `localStorage`. |
| NFR-16 | State-changing requests are protected against cross-site request forgery. Sign-in, password reset and promo-code attempts are rate-limited. |
| NFR-17 | A content security policy restricts scripts to the store's own and the gateway's. |
| NFR-18 | Personal data is collected only where a requirement here needs it; customers can export and delete theirs. Marketing consent is opt-in and recorded. |

### Compatibility and resilience

| ID | Requirement |
|---|---|
| NFR-19 | Supported browsers: the last two versions of Chrome, Edge, Firefox and Safari, and iOS Safari 16 or later. The CSS uses `:has()`, `aspect-ratio` and `dvh` units, which all of these support. |
| NFR-20 | Layouts work from 360px to 1920px wide and with text zoomed to 200%. |
| NFR-21 | Every list has a loading state, an empty state and an error state with a way to retry. |
| NFR-22 | If the bag or wishlist service is unreachable, browsing still works. |
| NFR-23 | Client and server errors are reported to an error-tracking service with the route and release version. |

### Search engines and sharing

| ID | Requirement |
|---|---|
| NFR-24 | Each page has a unique title and description, a canonical URL, and Open Graph tags with an image. |
| NFR-25 | An XML sitemap lists products and categories and updates automatically. |
| NFR-26 | Structured data: Product on product pages, BreadcrumbList on listing and product pages, Organization on the home page. |
| NFR-27 | Bag, checkout, account and search-result pages are marked `noindex`. |

### Language and money

| ID | Requirement |
|---|---|
| NFR-28 | One language and one currency at launch. |
| NFR-29 | No customer-facing text is hard-coded inside components; it lives in one place so a second language can be added without a rewrite. |
| NFR-30 | Prices, dates and numbers are formatted with the platform's `Intl` APIs from the active locale, not by hand. |

## 11. Analytics

Events follow the GA4 e-commerce naming so any analytics tool can consume them. Each carries the product ids, names, variants, prices and currency involved.

| Event | Fired when |
|---|---|
| `view_item_list` | A listing, rail or search result becomes visible |
| `select_item` | A product card is clicked |
| `view_item` | A product page loads |
| `add_to_wishlist` | The heart is switched on |
| `add_to_cart` · `remove_from_cart` | A bag line is added, increased, decreased or removed |
| `view_cart` | The bag drawer or page opens |
| `begin_checkout` | Checkout loads with items |
| `add_shipping_info` | Step 2 is completed — include the method |
| `add_payment_info` | A payment method is chosen — include the type |
| `purchase` | The confirmation page loads for a paid order — **once per order**, even on refresh |
| `search` | A search is submitted — include the term and result count |
| `sign_up` · `login` | An account is created or signed into — include the method |

Also record, as plain events: filter and sort use on listings, size-guide opens, and checkout validation errors by field. These three show where the design is failing people.

## 12. What the business must supply

The mockup is filled with placeholders. Before launch someone has to provide:

- [ ] Brand name, wordmark and domain
- [ ] Product data: names, descriptions, materials, care, prices, SKUs, variants and stock
- [ ] Product photography: at least four images per colour, 4:5, one on a model; minimum 1600px on the short side
- [ ] Editorial photography for the home page, story page and menus
- [ ] Size charts for each garment type, in inches and centimetres, and a fit note for each product
- [ ] Shipping rules: methods, prices, free-shipping threshold, regions served, cut-off times
- [ ] Tax rules for each region sold to
- [ ] Policies: returns, privacy, terms of sale, cookies
- [ ] Help content: FAQ answers, contact channels and hours
- [ ] Transactional email copy: order confirmed, shipped, delivered, password reset, welcome
- [ ] Store addresses and opening hours, if there are stores
- [ ] Accounts with: the payment gateway, an email-sending service, and an analytics tool

## 13. Decisions needed

These shape the build and aren't settled by the mockup. Each has a recommendation so work can start, but they're yours to make.

| # | Decision | Recommendation | Affects |
|---|---|---|---|
| 1 | **Where do you sell, in what currency and language?** | Decide first — the next three follow from it. The mockup assumes USD and English. | Gateway, tax, shipping, address form |
| 2 | **Commerce backend** | Don't build one from scratch. Use a headless commerce platform — open-source (e.g. Medusa, Saleor) if you want to host and own it, or hosted (e.g. Shopify's Storefront API) if you'd rather not run servers. Either gives you products, stock, orders, promotions and an admin on day one. | Everything in §9, hosting cost, admin |
| 3 | **Payment gateway(s)** | Choose by market. A global processor such as Stripe, Adyen or PayPal where they operate; local wallets and cash on delivery where those dominate (for example Razorpay in India, eSewa or Khalti in Nepal). Check availability for your business's country before designing around one. | §7, fees, methods shown |
| 4 | ~~React framework~~ **Decided: React with Vite, client-rendered (no Next.js).** | Still open: how product and category pages are pre-rendered for crawlers and link previews — a build step, or the host's pre-render service. | NFR-02, hosting |
| 5 | **Guest checkout** | Yes, as the default (CHK-01). | Conversion |
| 6 | **Sign-in methods** | Email and password at launch; add Google and Apple after. | AUTH-06 |
| 7 | **Reviews** | Start with a reviews service rather than building moderation tooling. | PDP-16, PDP-17 |
| 8 | **Who edits home-page content, and how?** | A headless CMS, or the commerce platform's own content fields, if non-developers will edit it. A typed config file in the repository if only developers will. | HOME-02, GLB-04 |
| 9 | **Tax** | Use the platform's or gateway's tax calculation rather than a flat rate. | CART-07, CHK-13 |
| 10 | **Cash on delivery** | Offer only if your market expects it; it brings failed deliveries and cash handling. | PAY-09 |

## 14. Screens not yet designed

The mockup covers the buying journey end to end. These are needed for launch and aren't drawn yet; each can be assembled from existing components without new design work.

| Screen | Build it from |
|---|---|
| Set a new password (`/reset-password`) | The `forgot-password.html` layout with two password fields and the strength meter from registration |
| Order detail (`/account/orders/{id}`) | The body of `order-confirmation.html` inside the account layout |
| Legal pages | `.container--text` with `.prose` — one long-form template |
| Cookie consent | A bottom `.panel` with two buttons; no modal |
| Payment "still confirming" timeout (PAY-05) | The processing state of `payment.html` with different copy and a link to the account |
| Address add/edit form | The checkout address `.form-grid` inside a modal |
| Transactional emails | Simplified, table-based versions of the confirmation page using the same colours and type |
| Server error (500) | The `404.html` layout with different copy |

## 15. Research behind the design

Design decisions in the mockup lean on published e-commerce usability research. The figures below came from search-result summaries of these sources rather than the full reports, so treat them as directional and check the originals before quoting them.

| Decision in the mockup | What the research says | Source |
|---|---|---|
| Guest checkout is the default and as prominent as sign-in (CHK-01, AUTH-07) | 62% of sites fail to make guest checkout the most prominent option, which effectively hides it; a guest option styled as a plain text link is often missed | [Baymard — Checkout UX guide](https://baymard.com/learn/checkout-flow-ux-optimization) |
| Eight required fields in step 1; optional fields labelled (CHK-04, CHK-05) | The average checkout has 11.3 form fields and 22% of shoppers have abandoned one for being too complicated; many sites need only eight | [Baymard — Checkout form optimisation](https://baymard.com/blog/checkout-form-optimization) · [Shopify — Checkout optimisation](https://www.shopify.com/blog/ecommerce-checkout-optimization) |
| Input is never cleared by an error (CHK-07) | Preserve what the user entered after a validation error | [Baymard — Checkout UX guide](https://baymard.com/learn/checkout-flow-ux-optimization) |
| The full total is visible from the bag onward (CART-10, CHK-13) | Costs revealed late are a leading cause of abandonment | [Shopify — Checkout optimisation](https://www.shopify.com/blog/ecommerce-checkout-optimization) |
| Size guide link beside the size selector, with a route to support inside it (PDP-06, PDP-14) | Test participants who couldn't find the size guide guessed or abandoned; 94% of apparel sites get at least one core apparel practice wrong | [Baymard — Apparel size information](https://baymard.com/blog/apparel-size-information) · [Baymard — Five apparel best practices](https://baymard.com/blog/apparel-5-best-practices) |
| On-model photography and visible thumbnails (PDP-01) | Shoppers judge fit and length from clothing shown on a person; thumbnails make additional images discoverable | [Baymard — Apparel UX](https://baymard.com/industries/apparel-ux) |
| Declined payments keep the order and explain what happened (PAY-06) | Recovery from a declined card is a recognised checkout weak point | [Baymard — Credit card declined](https://baymard.com/research-articles/credit-card-declined) |

Two choices are design judgement rather than research findings — the search turned up no study on either: using **both** a bag drawer (to keep people shopping) and a full bag page (for editing and promo codes), and the **sticky add-to-bag bar** on product pages. Both are common in current commercial themes — for example [Modave on ThemeForest](https://themeforest.net/item/modave-multipurpose-woocommerce-wordpress-theme/58574501) lists a sticky add-to-cart bar, a free-shipping bar and a back-in-stock notifier — and both are worth testing once there is traffic.
