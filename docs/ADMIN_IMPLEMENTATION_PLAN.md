# Admin implementation plan — from mockup to a working back office

**Status:** Draft 1.0 · December 2026
**Backend:** [`backend/IMPLEMENTATION_GUIDE.md`](../backend/IMPLEMENTATION_GUIDE.md) and [`backend/API_ENDPOINTS.md`](../backend/API_ENDPOINTS.md), which list every endpoint in full.
**Read first:** the admin mockup at [`admin/index.html`](../admin/index.html); [`admin/design-system.html`](../admin/design-system.html) for every admin component; [`admin/css-guide.html`](../admin/css-guide.html) for how its CSS is written. The storefront has its own plan in [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md).

This plan turns the admin mockup into the tool staff use to run the shop: orders, products, customers, discounts, home-page content and settings. It assumes the Django backend and is written so the front end can be built in either React or Angular; section 2 lists both.

## Contents

1. [The approach in brief](#1-the-approach-in-brief)
2. [Stack](#2-stack)
3. [Where the admin lives](#3-where-the-admin-lives)
4. [Screens and routes](#4-screens-and-routes)
5. [Project structure](#5-project-structure)
6. [Component inventory](#6-component-inventory)
7. [Data and API](#7-data-and-api)
8. [Order states](#8-order-states)
9. [Sign-in, roles and the audit log](#9-sign-in-roles-and-the-audit-log)
10. [Forms and saving](#10-forms-and-saving)
11. [Phases](#11-phases)
12. [Testing](#12-testing)
13. [Definition of done](#13-definition-of-done)
14. [Risks](#14-risks)
15. [Launch checklist](#15-launch-checklist)

---

## 1. The approach in brief

1. **A separate app, the same design system.** The admin is its own front-end project with its own sign-in and its own deploy. It imports the storefront's `tokens.css`, `base.css` and `components.css` unchanged and adds `admin.css` on top.
2. **The server owns every rule.** What a member of staff may see, and which order actions are allowed, is decided in Django. The front end asks and draws the answer; it never decides.
3. **Orders first.** Fulfilling orders is the daily job and the one thing Django's built-in admin does badly. Products, discounts and content can be managed in Django's admin until their screens are built.
4. **Three patterns cover most screens.** A list page (tabs, search, table, bulk actions), an editor page (cards, form, save bar) and a detail page (status, actions, timeline). Build each once, well, and the rest is configuration.
5. **Let the mockup be the test.** Every built screen is compared, by screenshot, with the mockup page it came from.

## 2. Stack

The backend is settled. The front-end framework is the one open choice: the storefront is React, and Angular is the stronger skill on the team. Both work; pick one in phase 0 and use its column.

| Concern | If React | If Angular | Notes |
|---|---|---|---|
| App | Vite + React + TypeScript (strict) | Angular CLI, standalone components, strict mode | A client-rendered single-page app either way. No search-engine concerns: the admin is private. |
| Routing | TanStack Router, file-based | Angular Router with lazy routes | List filters live in the URL so a filtered list can be bookmarked and shared. |
| Server data | TanStack Query | `HttpClient` + a small per-feature store (signals) | Lists refetch after any change that could alter them. |
| HTTP | Axios instance with `withCredentials` | `HttpClient` with an interceptor | One place for the base URL, the CSRF header and turning API errors into typed errors. |
| Forms | React Hook Form + Zod | Reactive Forms (typed) + validators | Product and settings editors are large forms; both handle dirty tracking. |
| Client state | Zustand: toasts, open dialog, sidebar | A signal-based service | Server data never goes here. |
| Dialogs, tabs, menus | Radix Primitives | Angular CDK (overlay, a11y, drag-drop) | Focus trapping and drag-to-reorder are not worth hand-writing. |
| Tables | TanStack Table (headless) | Angular CDK table | Headless, so the mockup's `.adm-table` markup and CSS stay as they are. |
| Styling | The existing CSS, split per component, same class names | The same, with `ViewEncapsulation.None` or global styles | Don't adopt a component library with its own look (Material, Ant). The mockup is the look. |
| Charts | A small hand-written SVG bar chart, as in the mockup | The same | One chart, one series. A charting library is not justified yet. |
| Tests | Vitest + Testing Library, Playwright | Jest or Karma + Testing Library, Playwright | Playwright end-to-end tests are identical for both. |

**Shared by both**

| Concern | Choice | Why |
|---|---|---|
| Backend | **Django** + **Django REST Framework** | Decided. |
| API types | **drf-spectacular** publishes an OpenAPI schema; **openapi-typescript** (or `ng-openapi-gen`) turns it into TypeScript types in CI | The front end cannot drift from the API without the build failing. |
| Sign-in | Django **session cookie** + CSRF token, on the same site as the API | No tokens in browser storage. `SameSite=Lax`, `Secure`, `HttpOnly`. |
| Two-step sign-in | `django-otp` (authenticator app codes) | Required for every staff account. |
| Permissions | Django groups and permissions, exposed by `/api/v1/admin/me` | One source of truth for what each role can do. |
| Background work | Celery (or Django-Q) for emails, exports, refunds that call the gateway | An admin click must return quickly. |

> **Django's own admin stays.** Keep it at a private URL for developers and the owner: fixing a bad record, managing staff accounts, anything the custom admin doesn't cover yet. It is the safety net, not the daily tool.

## 3. Where the admin lives

```
repo/
├── apps/
│   ├── storefront/        the React shop
│   └── admin/             this app
├── packages/
│   ├── styles/            tokens.css · base.css · components.css   (one copy, used by both)
│   └── api-types/         generated from the OpenAPI schema
├── backend/               Django project
└── mockup/                this repository's HTML, the visual reference
```

- **Address:** `admin.example.com`, with the API at `api.example.com` or under `/api` on the same host. The same registrable domain is what lets the session cookie work without cross-site exceptions.
- **Deploy:** static files, built and released separately from the storefront. An admin release never risks the shop.
- **Access:** not linked from the storefront, `noindex`, and ideally behind an IP allow-list or VPN in addition to sign-in.
- If the admin is Angular, `packages/styles` is still shared; only `api-types` generation differs.

## 4. Screens and routes

| Route | Mockup page | Pattern | Needs | Who |
|---|---|---|---|---|
| `/login` | `admin/login.html` | Form | Email, password, 6-digit code | Everyone |
| `/` | `admin/index.html` | Dashboard | Sales summary, daily series, recent orders, to-do counts, low stock, top products | All staff |
| `/orders` | `admin/orders.html` | List | Paged orders; tabs All · To fulfil · Unpaid · Shipped · Completed · Returns; search; bulk ship, print, archive | Fulfilment and above |
| `/orders/:number` | `admin/order.html` | Detail | Order, allowed actions, timeline, customer, notes | Fulfilment and above |
| `/products` | `admin/products.html` | List | Paged products; tabs by status and stock; search; bulk status change | Catalogue and above |
| `/products/new`, `/products/:id` | `admin/product.html` | Editor | Details, media, pricing, variants and stock, search listing, status, organisation | Catalogue and above |
| `/customers` | `admin/customers.html` | List | Paged customers, segments, search | Manager and above |
| `/discounts` | `admin/discounts.html` | List + dialog | Codes with status and usage; create and edit in a dialog | Manager and above |
| `/content` | `admin/content.html` | Editor | Home sections (order, on/off), hero, announcement bar, navigation | Content and above |
| `/settings/*` | `admin/settings.html` | Editor, tabbed | General, shipping, payments, taxes, staff | Owner |

List state lives in the URL: `/orders?tab=unfulfilled&q=lindqvist&page=2`. The back button, a reload and a pasted link all restore the same view.

## 5. Project structure

Feature folders, the same shape in either framework.

```
apps/admin/src/
├── app/                 shell (sidebar, top bar), routes, route guards
├── ui/                  admin components from section 6: Card, DataTable, PageHead, StatusPill …
├── features/
│   ├── auth/            login, two-step, session, permission helpers
│   ├── dashboard/
│   ├── orders/          list, detail, status card, action dialogs, order api
│   ├── products/        list, editor, media, variants, product api
│   ├── customers/
│   ├── discounts/
│   ├── content/
│   └── settings/
├── lib/                 http client, api error, formatters (money, dates), query helpers
└── styles/              admin.css split per component
```

Rules: a feature may import from `ui` and `lib`, never from another feature. Anything two features need moves down into `ui` or `lib`.

## 6. Component inventory

Every row is shown live, with its states, on [`admin/design-system.html`](../admin/design-system.html). Storefront components the admin reuses unchanged (`Button`, `Field`, `Input`, `Select`, `Checkbox`, `Switch`, `Tabs`, `Segmented`, `Modal`, `Toast`, `Alert`, `Badge`, `Status`, `Pagination`, `Empty`, `Icon`) are in the storefront plan and are not repeated here.

| Component | Mockup classes | Main inputs | Used on |
|---|---|---|---|
| `AdminShell` | `.adm` `.adm__main` `.adm__page` | `narrow` | Every signed-in screen |
| `Sidebar` | `.adm-side` `.adm-nav` | Items filtered by permission, badge counts | Shell |
| `TopBar` | `.adm-top` `.adm-search` `.adm-user` | Current user, unread count | Shell |
| `PageHead` | `.adm-head` `.adm-back` | `title`, `sub`, `back`, status slot, actions slot | Every screen |
| `Card` | `.adm-card` + `__head` `__body` `__foot` | `title`, `description`, `flush`, action and footer slots | Everywhere |
| `Columns` | `.adm-cols` | Main and side slots (2:1, stacks under 1024px) | Detail and editor pages |
| `FormGrid` | `.adm-form-grid` | Two columns; a child can span both | Editors |
| `KpiTile` | `.adm-kpis` `.adm-kpi` `.adm-delta` | `label`, `value`, `delta`, `direction`, `note` | Dashboard |
| `BarChart` | `.adm-chart` | `data`, `format`, `label` | Dashboard |
| `DataTable` | `.adm-table` `.adm-table-wrap` | Columns, rows, selectable, row link, empty state | All lists, variants |
| `ListToolbar` | `.adm-toolbar` `.adm-filter` | Tabs with counts, search, extra actions | All lists |
| `BulkBar` | `.adm-bulk` | Selected count, actions | Orders, products |
| `StatusPill` | `.status` `.status--*` | `value`; tone comes from one map | Lists, heads |
| `StatusTracks` | `.adm-tracks` `.adm-track` | Steps, current step | Order detail |
| `ActionList` | `.adm-rows` | Allowed actions from the server | Order detail |
| `Timeline` | `.adm-timeline` | Events, newest first | Order detail |
| `SummaryList` | `.adm-dl` | Label and amount rows, total row | Order detail, refund dialog |
| `KeyValue` | `.adm-kv` | Labelled groups | Customer card |
| `CompactList` | `.adm-list` `.adm-thumb` | Rows with image, two lines, trailing value | Dashboard, order items |
| `Avatar`, `Person` | `.adm-avatar` `.adm-person` | Initials, name, second line | Lists, top bar |
| `MediaGrid` | `.adm-media` | Images, reorder, add, cover badge | Product editor |
| `SortableRows` | `.adm-rows` `.adm-drag` | Rows with a drag handle, switch and edit button | Content |
| `HeroPreview` | `.adm-preview` | Eyebrow, title, text, button label, image | Content |
| `SaveBar` | `.adm-savebar` | `dirty`, `saving`, save and discard | Editors |
| `ConfirmDialog` | `.modal` + form | Title, body, confirm label, danger flag | Ship, refund, cancel, delete |

## 7. Data and API

All admin endpoints sit under `/api/v1/admin/` and require a signed-in staff user. They are separate from the storefront's public endpoints even when they read the same tables, because they return more (cost price, internal notes) and are permission-checked differently.

| Area | Endpoints |
|---|---|
| Session | `POST /auth/login` · `POST /auth/verify` (the 6-digit code) · `POST /auth/logout` · `GET /me` (user, role, permissions) |
| Dashboard | `GET /dashboard?days=14` (totals, deltas, daily series, to-do counts, low stock, top products) |
| Orders | `GET /orders` · `GET /orders/{number}` · `POST /orders/{number}/actions/{action}` · `POST /orders/bulk-action` · `POST /orders/{number}/notes` |
| Products | `GET, POST /products` · `GET, PATCH, DELETE /products/{id}` · `POST /products/{id}/media` · `PUT /products/{id}/media/order` · `PATCH /variants/{id}` |
| Customers | `GET /customers` · `GET /customers/{id}` |
| Discounts | `GET, POST /discounts` · `GET, PATCH, DELETE /discounts/{id}` |
| Content | `GET, PUT /content/home` · `GET, PUT /content/announcement` · `GET, PUT /content/navigation` |
| Settings | `GET, PATCH /settings/{section}` · `GET, POST /staff` · `PATCH, DELETE /staff/{id}` |
| Exports | `POST /exports` (queued; emailed when ready) |

**Conventions, the same on every list**

- Paging: `?page=2&page_size=25`, answered as `{ count, results }`.
- Search: `?q=`. Filters: named parameters (`?fulfilment=unfulfilled&payment=paid`). Sorting: `?ordering=-created_at`.
- Tab counts come back with the list (`"counts": { "all": 14, "unfulfilled": 3, … }`) so the tabs never need a second request.
- Money is sent as integer minor units plus a currency code, and formatted in the browser.
- Errors use one shape: `{ "code": "not_allowed", "message": "…", "fields": { "price": ["…"] } }`.
- Every write is rejected with `409` if the record changed since it was loaded (see section 10).

## 8. Order states

The mockup's order page is the specification. The rules are in `A.actions` in [`admin/assets/admin.js`](../admin/assets/admin.js) and are restated here for the server.

An order has two statuses that move independently:

- **Payment:** `pending → paid → refunded`, or `pending → failed`
- **Fulfilment:** `unfulfilled → shipped → delivered → returned`, or `unfulfilled → cancelled`

| Action | Allowed when | Result | Side effects |
|---|---|---|---|
| `pay` | payment `pending`, fulfilment `unfulfilled` | payment `paid` | Receipt email |
| `ship` | payment `paid`, fulfilment `unfulfilled` | fulfilment `shipped` | Store carrier and tracking; shipping email |
| `deliver` | fulfilment `shipped` | fulfilment `delivered` | Normally set by the carrier's webhook, not by hand |
| `receive_return` | fulfilment `delivered` | fulfilment `returned` | Stock back in |
| `refund` | payment `paid`, fulfilment not `shipped` | payment `refunded`; an `unfulfilled` order also becomes `cancelled` | Refund through the gateway; stock back in if never shipped; refund email |
| `cancel` | fulfilment `unfulfilled`, payment `pending` or `paid` | fulfilment `cancelled`; a `paid` order also becomes `refunded` | Refund through the gateway if paid; stock released; cancellation email |

Automatic transitions come from webhooks, not staff: `pending → paid` and `pending → failed` from the payment gateway, `shipped → delivered` from the carrier.

**On the server**

```python
# orders/transitions.py — the only place a status may change
ACTIONS = {
    "ship": Action(
        can=lambda o: o.payment == "paid" and o.fulfilment == "unfulfilled",
        permission="orders.fulfil_order",
        apply=ship,          # sets status, saves tracking, queues the email
    ),
    # pay, deliver, receive_return, refund, cancel …
}

def allowed_actions(order, user):
    return [k for k, a in ACTIONS.items() if a.can(order) and user.has_perm(a.permission)]

@transaction.atomic
def run(order_id, key, user, data):
    order = Order.objects.select_for_update().get(pk=order_id)   # no two people act at once
    action = ACTIONS[key]
    if not (action.can(order) and user.has_perm(action.permission)):
        raise NotAllowed(key)
    action.apply(order, data)
    OrderEvent.objects.create(order=order, actor=user, kind=key, detail=data)
    return order
```

- `GET /orders/{number}` returns `allowedActions: ["ship", "refund", "cancel"]`. The Status card draws exactly those buttons, as the mockup does. The front end holds no copy of the rules.
- `POST /orders/{number}/actions/ship` runs the action and returns the updated order. If the order moved in the meantime the server answers `409 not_allowed` and the page reloads the order.
- Every action writes an `OrderEvent` row. The timeline is those rows, newest first.
- A refund calls the gateway. Record the intent first, call the gateway from a background job, and set `refunded` only when the gateway confirms; show "Refund in progress" until then.
- Bulk ship calls the same `run` for each order and reports how many moved and how many were skipped, as the mockup's message does.

## 9. Sign-in, roles and the audit log

- Staff sign in with email and password, then a 6-digit authenticator code. Sessions end after 12 hours, or 30 minutes idle.
- After five wrong passwords the account locks for 15 minutes. Sign-in attempts are rate-limited per address.
- A route guard checks `GET /me` before any screen renders. A `401` from any request sends the user to `/login` and returns them to where they were afterwards.

| Role | Orders | Refund and cancel | Products | Customers | Discounts | Content | Settings and staff |
|---|---|---|---|---|---|---|---|
| Owner | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Manager | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Fulfilment | ✓ | — | View | — | — | — | — |
| Catalogue | View | — | ✓ | — | — | — | — |
| Content | — | — | View | — | — | ✓ | — |

- The sidebar hides sections the role cannot open, and buttons the role cannot use are not drawn. This is a convenience only: the server checks every request.
- Customer email addresses and phone numbers are personal data. Roles without the Customers permission see names only on order pages.
- **Audit log:** every change made in the admin records who, when, what and the before and after values. Order events are one view of it; a full log is available to the owner under Settings.

## 10. Forms and saving

- **Editors save explicitly.** Nothing is saved until "Save" is pressed. The save bar appears when the form differs from what was loaded, and leaving the page with unsaved changes asks first.
- **Validation twice.** In the browser for speed (required, number ranges, a compare-at price above the price), and on the server as the authority. Server field errors are placed on the matching fields; anything else goes in an alert at the top of the form.
- **Two people, one record.** Each record carries `updated_at`. A save sends it back; if the record has changed since, the server answers `409` and the editor offers to reload, keeping the user's text visible so nothing is lost.
- **Destructive actions confirm.** Cancel, refund and delete each open a dialog that says what will happen in plain words. Delete is a soft delete (archived) wherever orders might reference the record.
- **Media.** Images upload straight to storage with a short-lived signed URL from the API, then the API is told the result. Show per-file progress; allow reordering by drag and by keyboard; the first image is the cover.
- **Lists stay fresh.** After any change, refetch the lists and counts it could affect (shipping an order changes the "To fulfil" count in the sidebar).

## 11. Phases

Effort is in working days for one developer who knows the chosen framework, and is a planning estimate, not a commitment. It assumes the Django models and the storefront's public API already exist.

| # | Phase | Days | Ends with |
|---|---|---|---|
| 0 | Decide and set up | 2 | A deployed, empty admin behind sign-in |
| 1 | Shell and components | 6–8 | Every admin component on a design-system route |
| 2 | Sign-in and permissions | 3–4 | Two-step sign-in, roles, guarded routes |
| 3 | Orders | 8–10 | **Milestone A: an order fulfilled end to end** |
| 4 | Products | 8–10 | Create, edit, media, variants, stock |
| 5 | Customers and discounts | 4–5 | Both lists, discount dialog |
| 6 | Dashboard | 3–4 | Real figures and chart |
| 7 | Content and settings | 6–8 | Home page editor, shipping, taxes, staff |
| 8 | Hardening and launch | 4–5 | **Milestone B: staff use it for real orders** |
| | **Total** | **44–56** | Roughly two and a half to three months for one person |

### Phase 0 — Decide and set up

- [ ] Choose React or Angular for the admin and record the decision.
- [ ] Create the app in `apps/admin`; move the shared CSS into `packages/styles`.
- [ ] Generate API types from the OpenAPI schema in CI.
- [ ] CI on every pull request: type-check, lint, unit tests, build. Preview deployment per branch, behind sign-in.

**Done when:** a "hello" page deploys from the main branch at the admin address and is unreachable without signing in.

### Phase 1 — Shell and components

- [ ] Import `tokens.css`, `base.css`, `components.css`, then `admin.css` split per component.
- [ ] `AdminShell`, `Sidebar` (drawer under 1024px), `TopBar`, `PageHead`.
- [ ] `Card`, `Columns`, `FormGrid`, `DataTable`, `ListToolbar`, `BulkBar`, `StatusPill`, `SaveBar`, `ConfirmDialog`, and the rest of section 6.
- [ ] A `/design-system` route that mirrors `admin/design-system.html`.

**Done when:** the route matches the mockup page by screenshot at 1440 and 900 pixels wide.

### Phase 2 — Sign-in and permissions

- [ ] Login and two-step screens; session handling; CSRF header on every write.
- [ ] `GET /me`; route guard; permission helper used by the sidebar and by buttons.
- [ ] `401` and `403` handling; idle timeout.

**Done when:** each of the five roles sees only its own sections, and the API refuses a request a role should not make even when sent by hand.

### Phase 3 — Orders

- [ ] `transitions.py`, `OrderEvent`, the action endpoint and bulk endpoint (section 8), with tests for every allowed and refused transition.
- [ ] Orders list: tabs with counts, search, paging, selection, bulk bar, URL state.
- [ ] Order detail: status card, action dialogs (ship, refund, cancel), timeline, customer card, notes, packing slip print view.
- [ ] Gateway refund through a background job; carrier and payment webhooks update status.

**Milestone A — done when:** a test order placed on the staging storefront is marked shipped in the admin, the customer receives the tracking email, and a refund from the admin reaches the gateway's test dashboard.

### Phase 4 — Products

- [ ] Products list with status and stock tabs, search, bulk status change.
- [ ] Editor: details, pricing with margin, organisation, search listing, save bar, conflict handling.
- [ ] Media upload, reorder, cover image.
- [ ] Variants table with inline price and stock; low-stock threshold.

**Done when:** a product created in the admin appears correctly on the storefront listing and product pages, sale price and badges included.

### Phase 5 — Customers and discounts

- [ ] Customers list with segments and search; customer detail with order history.
- [ ] Discounts list; create and edit dialog; validation of dates, limits and overlapping codes.

**Done when:** a code created in the admin applies at the storefront checkout and its usage count rises.

### Phase 6 — Dashboard

- [ ] Summary endpoint with totals, deltas against the previous period and a daily series.
- [ ] KPI tiles, bar chart with hover and a table fallback, recent orders, to-do list, low stock, top products.
- [ ] Period switch (7, 14, 30 days) in the URL.

**Done when:** the figures match a direct database query for the same period.

### Phase 7 — Content and settings

- [ ] Home sections: reorder, show and hide, hero editor with live preview, announcement bar, navigation.
- [ ] Storefront reads published content from the API; a "Preview" link shows unpublished changes.
- [ ] Settings: general, shipping rates, taxes, payment methods, staff invitations and roles.

**Done when:** a content editor can change the hero and the announcement bar without a developer, and see the change on the storefront.

### Phase 8 — Hardening and launch

- [ ] Accessibility pass: keyboard through every list and dialog, focus return, screen-reader labels on icon buttons, table headers.
- [ ] Audit log screen; export jobs; error tracking; slow-query review on every list endpoint.
- [ ] Security review: permission tests for every endpoint, rate limits, session settings, access restriction.
- [ ] Train staff; run one working day in parallel with the old process.

**Milestone B — done when:** staff fulfil a full day's orders in the admin with no developer help.

## 12. Testing

| Layer | Tool | What it proves |
|---|---|---|
| Transition rules | Django tests | Every action is allowed exactly when the table in section 8 says, and refused otherwise |
| Permissions | Django tests, one per endpoint per role | A role cannot do what the matrix in section 9 denies |
| Components | Component tests | Table selection, bulk bar, save bar dirty state, dialog focus |
| End to end | Playwright against staging | Sign in, fulfil an order, refund an order, create a product, create a discount |
| Visual | Playwright screenshots against the mockup | No drift from the design |
| Accessibility | axe in Playwright on every screen | No critical or serious issues |

## 13. Definition of done

A screen is done when:

- [ ] It matches its mockup page at 1440 and 900 pixels wide, and is usable at 390.
- [ ] Loading, empty, error and no-permission states exist.
- [ ] List state survives a reload and the back button.
- [ ] Every write shows a success or failure message, and the lists it affects refresh.
- [ ] It works by keyboard alone; focus is visible and returns to where it was after a dialog closes.
- [ ] The server refuses the same action when the role lacks permission.
- [ ] The change is recorded in the audit log.

## 14. Risks

| Risk | Likelihood | What to do |
|---|---|---|
| Order rules end up in both the front end and the back end, and drift | High | Only the server decides. The front end draws `allowedActions` and nothing else. |
| Two staff act on the same order at once | Medium | Row lock in the transition; `409` and reload in the browser. |
| A refund is marked done but the gateway refused it | Medium | Status changes only on the gateway's confirmation; show "in progress" until then. |
| List pages slow down as orders grow | Medium | Paging on the server from day one, indexes on status and date, counts in one query. |
| Personal data exposed to the wrong role | Medium | Field-level checks in the serializer, tested per role. |
| The admin grows a second design language | Low | No component library with its own look; new components go on the design-system page first. |
| Building every screen before staff can use any | Medium | Orders ship first; Django's admin covers the rest until its phase. |

## 15. Launch checklist

- [ ] Every staff account has two-step sign-in turned on; no shared accounts.
- [ ] Session cookies are `Secure`, `HttpOnly`, `SameSite=Lax`; CSRF checks are on.
- [ ] The admin is `noindex` and restricted by network where possible.
- [ ] Django's own admin is at a non-default URL and limited to the owner and developers.
- [ ] Payment and carrier webhooks are verified by signature.
- [ ] Refund, cancel and delete each require a confirmation and are in the audit log.
- [ ] Error tracking and uptime checks are live for the admin and the API.
- [ ] Database backups are tested by restoring one.
- [ ] Staff have a one-page guide for fulfilling, refunding and cancelling an order.
