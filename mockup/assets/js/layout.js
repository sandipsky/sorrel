/* SORREL — Shared templates (site chrome + repeated blocks)
   Each function here is one React component in the real build:
   Header, MobileNav, SearchPanel, CartDrawer, Footer, ProductCard, LineItem. */
(function () {
  const S = window.SORREL;
  const icon = S.icon;
  const E = S.editorial;
  const page = document.body.dataset.page || '';

  S.money = (n) => S.config.currency + (Number.isInteger(n) ? n : n.toFixed(2));
  S.tpl = {};

  /* ---- Product card ------------------------------------------------------ */

  S.tpl.price = (p) =>
    p.compareAt
      ? `<span class="price"><span class="visually-hidden">Was</span><s class="price__was">${S.money(p.compareAt)}</s><span class="visually-hidden">Now</span><span class="price__now--sale">${S.money(p.price)}</span></span>`
      : `<span class="price">${S.money(p.price)}</span>`;

  S.tpl.badge = (p) => {
    if (!p.badge) return '';
    const cls = { Sale: 'badge--sale', 'Sold out': 'badge--muted', Bestseller: 'badge--dark' }[p.badge] || '';
    const text = p.badge === 'Sale' ? `−${Math.round((1 - p.price / p.compareAt) * 100)}%` : p.badge;
    return `<span class="badge ${cls}">${text}</span>`;
  };

  S.tpl.productCard = (p, { compact = false, lazy = true } = {}) => {
    const wished = S.wish && S.wish.has(p.id);
    const oneSize = p.sizes.length === 1;
    let quick;
    if (p.isSoldOut) {
      quick = `<div class="product-card__quick"><a class="btn btn--secondary btn--sm btn--block" href="${p.url}">Notify me when back</a></div>`;
    } else if (oneSize) {
      quick = `<div class="product-card__quick"><button class="btn btn--sm btn--block" data-quick-add="${p.id}" data-size="${p.sizes[0]}">${icon('plus')} Add to bag</button></div>`;
    } else {
      quick = `<div class="product-card__quick">
        <div class="product-card__quick-head"><span class="label">Quick add</span><span class="small">Select size</span></div>
        <div class="size-list">${p.sizes
          .map((s) => `<button class="size${p.soldOut.includes(s) ? ' is-unavailable' : ''}" data-quick-add="${p.id}" data-size="${s}" ${p.soldOut.includes(s) ? 'disabled aria-label="' + s + ', sold out"' : `aria-label="Add size ${s} to bag"`}>${s}</button>`)
          .join('')}</div>
      </div>`;
    }
    return `<article class="product-card${compact ? ' product-card--compact' : ''}${p.isSoldOut ? ' is-soldout' : ''}" data-product="${p.id}">
      <div class="product-card__media media media--4x5">
        <a class="product-card__link" href="${p.url}" tabindex="-1" aria-hidden="true">
          <img class="product-card__img" src="${p.image}" alt="" ${lazy ? 'loading="lazy"' : ''} width="800" height="1000">
          <img class="product-card__img product-card__img--hover" src="${p.imageHover}" alt="" loading="lazy" width="800" height="1000">
        </a>
        <div class="product-card__badges">${S.tpl.badge(p)}</div>
        <button class="product-card__wish icon-btn" data-wish="${p.id}" aria-pressed="${wished}" aria-label="Save ${p.name} to wishlist">${icon('heart')}</button>
        ${compact ? '' : quick}
      </div>
      <div class="product-card__body">
        <h3 class="product-card__name"><a href="${p.url}">${p.name}</a></h3>
        ${S.tpl.price(p)}
        <p class="product-card__meta">${S.catLabel(p.category, p.gender)}${p.colors.length > 1 ? ` · ${p.colors.length} colours` : ''}</p>
        <div class="product-card__swatches swatch-list swatch-list--sm" aria-hidden="true">${p.colors
          .slice(0, 4)
          .map((c) => `<span class="swatch swatch--sm" style="--sw:${S.colors[c].hex}"></span>`)
          .join('')}</div>
      </div>
    </article>`;
  };

  /* ---- Cart line item ---------------------------------------------------- */

  S.tpl.lineItem = (line, { mini = false } = {}) => {
    const p = S.byId(line.id);
    if (!p) return '';
    const key = `${line.id}|${line.color}|${line.size}`;
    const meta = `${S.colors[line.color] ? S.colors[line.color].name : line.color} · ${line.size}`;
    if (mini) {
      return `<div class="line-item line-item--mini">
        <div class="line-item__media media media--4x5"><span class="line-item__qty-badge num">${line.qty}</span><img src="${p.thumb}" alt=""></div>
        <div class="line-item__body">
          <div class="line-item__top"><span class="line-item__name">${p.name}</span><span class="price">${S.money(p.price * line.qty)}</span></div>
          <p class="line-item__meta">${meta}</p>
        </div>
      </div>`;
    }
    return `<div class="line-item" data-line="${key}">
      <a class="line-item__media media media--4x5" href="${p.url}"><img src="${p.thumb}" alt="${p.name}"></a>
      <div class="line-item__body">
        <div class="line-item__top"><a class="line-item__name" href="${p.url}">${p.name}</a>${
          p.compareAt
            ? `<span class="price"><s class="price__was">${S.money(p.compareAt * line.qty)}</s><span class="price__now--sale">${S.money(p.price * line.qty)}</span></span>`
            : `<span class="price">${S.money(p.price * line.qty)}</span>`
        }</div>
        <p class="line-item__meta">${meta}</p>
        <div class="line-item__bottom">
          <div class="qty qty--sm" role="group" aria-label="Quantity">
            <button data-qty="-1" data-key="${key}" aria-label="Decrease quantity">${icon('minus')}</button>
            <input type="text" inputmode="numeric" value="${line.qty}" aria-label="Quantity" readonly>
            <button data-qty="1" data-key="${key}" aria-label="Increase quantity">${icon('plus')}</button>
          </div>
          <button class="line-item__remove" data-remove="${key}">Remove</button>
        </div>
      </div>
    </div>`;
  };

  /* ---- Header ------------------------------------------------------------ */

  S.tpl.header = () => `
  <div class="announce on-dark">
    <div class="container announce__inner">
      <div class="announce__side"><a href="help.html">Help</a><a href="about.html#stores">Find a store</a></div>
      <div class="announce__msgs" aria-live="off">
        <p class="is-active">Free standard shipping on orders over ${S.money(S.config.freeShippingThreshold)}</p>
        <p>The Autumn Edit has landed — <a href="shop.html">shop new arrivals</a></p>
        <p>Free 30-day returns, always</p>
      </div>
      <div class="announce__side"><a href="#">USD $</a><a href="#">English</a></div>
    </div>
  </div>
  <header class="header" data-header>
    <div class="container header__inner">
      <div class="header__left">
        <button class="icon-btn header__burger show-tablet" data-open="mobile-nav" aria-label="Open menu">${icon('menu')}</button>
        <a class="logo header__logo" href="index.html" aria-label="Sorrel — home">Sorrel<i>.</i></a>
      </div>
      <nav class="header__nav hide-tablet" aria-label="Main">
        <ul>
          <li><a class="header__link" href="shop.html" ${page === 'shop' && !location.search ? 'aria-current="page"' : ''}>Shop</a></li>
          <li><a class="header__link" href="shop.html?gender=women">Women</a></li>
          <li><a class="header__link" href="shop.html?gender=men">Men</a></li>
          <li><a class="header__link" href="shop.html?category=Accessories">Accessories</a></li>
          <li><a class="header__link" href="about.html" ${page === 'about' ? 'aria-current="page"' : ''}>Our story</a></li>
        </ul>
      </nav>
      <div class="header__tools">
        <button class="icon-btn" data-open="search" aria-label="Search">${icon('search')}</button>
        <a class="icon-btn hide-mobile" href="login.html" aria-label="Account">${icon('user')}</a>
        <a class="icon-btn hide-mobile" href="wishlist.html" aria-label="Wishlist">${icon('heart')}<span class="count" data-wish-count></span></a>
        <button class="icon-btn" data-open="cart-drawer" aria-label="Open bag">${icon('bag')}<span class="count" data-cart-count></span></button>
      </div>
    </div>
  </header>`;

  /* ---- Mobile nav -------------------------------------------------------- */

  const mnavGroup = (label, gender) => `<details>
      <summary>${label}${icon('chevron-right')}</summary>
      <div class="mnav__sub">
        <a href="shop.html?gender=${gender}&sort=new">New arrivals</a>
        ${S.categoriesFor(gender).map((c) => `<a href="${S.catUrl(c, gender)}">${S.catLabel(c, gender)}</a>`).join('')}
        <a href="shop.html?gender=${gender}">View all</a>
      </div>
    </details>`;

  S.tpl.mobileNav = () => `
  <div class="drawer drawer--left" id="mobile-nav" role="dialog" aria-modal="true" aria-label="Menu">
    <div class="scrim" data-close></div>
    <div class="drawer__panel">
      <div class="drawer__head">
        <a class="logo" href="index.html">Sorrel<i>.</i></a>
        <button class="icon-btn" data-close data-autofocus aria-label="Close menu">${icon('close')}</button>
      </div>
      <div class="drawer__body">
        <nav class="mnav__list" aria-label="Mobile">
          <a href="shop.html">Shop</a>
          ${mnavGroup('Women', 'women')}
          ${mnavGroup('Men', 'men')}
          <a href="shop.html?category=Accessories">Accessories</a>
          <a href="about.html">Our story</a>
        </nav>
      </div>
      <div class="drawer__foot mnav__foot">
        <a href="login.html">${icon('user')} Sign in or create account</a>
        <a href="wishlist.html">${icon('heart')} Wishlist</a>
        <a href="help.html">${icon('chat')} Help &amp; contact</a>
        <a href="about.html#stores">${icon('pin')} Find a store</a>
      </div>
    </div>
  </div>`;

  /* ---- Search ------------------------------------------------------------ */

  S.tpl.search = () => `
  <div class="search" id="search" role="dialog" aria-modal="true" aria-label="Search">
    <div class="scrim" data-close></div>
    <div class="search__panel">
      <div class="container">
        <form class="search__bar" role="search" action="shop.html">
          ${icon('search', 'icon--lg')}
          <input class="search__input" type="search" name="q" placeholder="Search for coats, knitwear, shirts…" aria-label="Search products" autocomplete="off" data-search-input>
          <button type="button" class="icon-btn" data-close aria-label="Close search">${icon('close')}</button>
        </form>
        <div class="search__body">
          <div class="search__aside">
            <h3 class="label">Trending</h3>
            <ul>
              <li><a href="shop.html?category=Outerwear">Wool coats</a></li>
              <li><a href="shop.html?category=Knitwear">Merino knitwear</a></li>
              <li><a href="product.html?id=waxed-field-jacket">Waxed field jacket</a></li>
              <li><a href="shop.html?category=Shirts%20%26%20Blouses">Poplin shirts</a></li>
              <li><a href="help.html">Gift cards</a></li>
            </ul>
          </div>
          <div class="search__results">
            <div class="search__results-head"><h3 class="label" data-search-label>Popular right now</h3><a class="small link" href="shop.html">View all</a></div>
            <div class="product-grid" style="--cols:4" data-search-results></div>
            <div class="empty hide" data-search-empty>
              <div class="empty__icon">${icon('search', 'icon--lg')}</div>
              <h3 class="h4">Nothing matched that</h3>
              <p>Check the spelling, or try a broader word like “coat” or “knit”.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>`;

  /* ---- Cart drawer ------------------------------------------------------- */

  S.tpl.cartDrawer = () => `
  <div class="drawer" id="cart-drawer" role="dialog" aria-modal="true" aria-label="Your bag">
    <div class="scrim" data-close></div>
    <div class="drawer__panel">
      <div class="drawer__head">
        <h2 class="drawer__title">Your bag<sup class="num" data-cart-count-text></sup></h2>
        <button class="icon-btn" data-close data-autofocus aria-label="Close bag">${icon('close')}</button>
      </div>
      <div class="ship-meter" data-ship-meter></div>
      <div class="drawer__body" data-cart-body></div>
      <div class="drawer__foot" data-cart-foot></div>
    </div>
  </div>`;

  S.tpl.shipMeter = (subtotal) => {
    const t = S.config.freeShippingThreshold;
    const left = Math.max(t - subtotal, 0);
    const pct = Math.min((subtotal / t) * 100, 100);
    return `<p>${icon('truck', 'icon--sm')}${
      left > 0 ? `<span>You’re <strong>${S.money(left)}</strong> away from free shipping</span>` : `<span><strong>You’ve unlocked free shipping.</strong></span>`
    }</p>
    <div class="progress ${left > 0 ? '' : 'progress--accent'}" role="progressbar" aria-valuemin="0" aria-valuemax="${t}" aria-valuenow="${Math.min(subtotal, t)}" aria-label="Progress to free shipping"><div class="progress__bar" style="--p:${pct}%"></div></div>`;
  };

  S.tpl.cartEmpty = () => `<div class="empty">
      <div class="empty__icon">${icon('bag', 'icon--lg')}</div>
      <h3 class="h3">Your bag is empty</h3>
      <p>Nothing here yet. The new season has just arrived — have a look around.</p>
      <a class="btn" href="shop.html">Shop new arrivals</a>
    </div>`;

  /* ---- Footer ------------------------------------------------------------ */

  S.tpl.footer = () => `
  <footer class="footer on-dark" id="footer">
    <div class="container">
      <div class="footer__top">
        <div class="footer__news">
          <span class="eyebrow">Newsletter</span>
          <h2 class="h2">Letters from the <em>studio</em></h2>
          <p class="muted">New collections, restocks and the occasional essay on making things properly. Twice a month. 10% off your first order.</p>
          <form class="news-form" data-demo-form="You’re on the list. Check your inbox for 10% off.">
            <label class="visually-hidden" for="news-email">Email address</label>
            <input id="news-email" type="email" placeholder="Email address" required autocomplete="email">
            <button type="submit">Subscribe ${icon('arrow-right', 'icon--sm')}</button>
          </form>
          <p class="footer__consent">By subscribing you agree to our <a href="#">Privacy Policy</a>. Unsubscribe any time.</p>
        </div>
        <div class="footer__cols">
          <nav class="footer__col" aria-label="Shop">
            <h3 class="label">Shop</h3>
            <ul>
              <li><a href="shop.html?gender=women">Women</a></li>
              <li><a href="shop.html?gender=men">Men</a></li>
              <li><a href="shop.html?category=Accessories">Accessories</a></li>
              <li><a href="shop.html?sort=new">New arrivals</a></li>
              <li><a href="shop.html?sale=1">Sale</a></li>
              <li><a href="help.html">Gift cards</a></li>
            </ul>
          </nav>
          <nav class="footer__col" aria-label="Help">
            <h3 class="label">Help</h3>
            <ul>
              <li><a href="help.html">Contact us</a></li>
              <li><a href="help.html#shipping">Shipping</a></li>
              <li><a href="help.html#returns">Returns &amp; exchanges</a></li>
              <li><a href="help.html#sizing">Size guide</a></li>
              <li><a href="account.html#orders">Track an order</a></li>
              <li><a href="help.html">FAQ</a></li>
            </ul>
          </nav>
          <nav class="footer__col" aria-label="Company">
            <h3 class="label">Company</h3>
            <ul>
              <li><a href="about.html">Our story</a></li>
              <li><a href="about.html#materials">Materials</a></li>
              <li><a href="about.html#repairs">Repairs for life</a></li>
              <li><a href="#">Journal</a></li>
              <li><a href="#">Careers</a></li>
            </ul>
          </nav>
          <div class="footer__col">
            <h3 class="label">Visit</h3>
            <address>14 Tanner Row<br>Portland, OR 97209</address>
            <p class="small mt-3">Mon–Sat 10–7<br>Sun 11–5</p>
            <p class="mt-3"><a class="link" href="about.html#stores">All stores</a></p>
          </div>
        </div>
      </div>
    </div>
    <div class="footer__bottom">
      <div class="container row row--between row--wrap">
        <ul>
          <li>© 2026 Sorrel Clothing Co.</li>
          <li><a href="#">Privacy</a></li>
          <li><a href="#">Terms</a></li>
          <li><a href="#">Cookies</a></li>
          <li><a href="#">Accessibility</a></li>
        </ul>
        <div class="pay-marks" aria-label="Accepted payment methods">
          <span class="pay-mark">VISA</span><span class="pay-mark">MASTERCARD</span><span class="pay-mark">AMEX</span><span class="pay-mark">PAYPAL</span><span class="pay-mark">APPLE PAY</span><span class="pay-mark">GOOGLE PAY</span>
        </div>
        <div class="row" style="gap: var(--sp-5)">
          <a class="footer__locale" href="#">${icon('globe', 'icon--sm')} United States · USD $</a>
          <div class="footer__social">
            <a class="icon-btn icon-btn--sm" href="#" aria-label="Instagram">${icon('instagram', 'icon--sm')}</a>
            <a class="icon-btn icon-btn--sm" href="#" aria-label="Pinterest">${icon('pinterest', 'icon--sm')}</a>
            <a class="icon-btn icon-btn--sm" href="#" aria-label="TikTok">${icon('tiktok', 'icon--sm')}</a>
          </div>
        </div>
      </div>
    </div>
  </footer>`;

  /* ---- Order totals + promo code (cart page, checkout, confirmation) ------- */

  S.tpl.totals = (t, { method = 'standard', final = false } = {}) => {
    const shipLabel = { standard: 'Standard', express: 'Express', pickup: 'Store pickup' }[method];
    const ship = !t.count ? '—' : t.shipping === 0 ? 'Free' : S.money(t.shipping);
    return `<dl class="summary">
      <div class="summary__row"><dt>Subtotal <span class="subtle">· ${t.count} item${t.count === 1 ? '' : 's'}</span></dt><dd>${S.money(t.subtotal)}</dd></div>
      ${t.discount ? `<div class="summary__row summary__row--discount"><dt>Discount <span class="badge badge--muted">${t.code}</span></dt><dd>−${S.money(t.discount)}</dd></div>` : ''}
      <div class="summary__row"><dt>Shipping <span class="subtle">· ${shipLabel}</span></dt><dd>${ship}</dd></div>
      <div class="summary__row"><dt>${final ? 'Tax' : 'Estimated tax'}</dt><dd>${S.money(t.tax)}</dd></div>
      <div class="summary__row summary__row--total"><dt>Total</dt><dd><span class="summary__cur">USD</span> ${S.money(t.total)}</dd></div>
    </dl>`;
  };

  S.tpl.promo = () => {
    const code = S.cart.promo();
    if (code)
      return `<div class="promo-applied">${icon('check-circle', 'icon--sm')}<span><strong>${code}</strong> applied · ${Math.round(S.config.promo[code] * 100)}% off</span><button class="link small" data-promo-remove>Remove</button></div>`;
    return `<form class="field" data-promo-form novalidate>
      <label class="field__label" for="promo-code">Gift card or discount code</label>
      <div class="input-join"><input class="input" id="promo-code" name="code" placeholder="Enter code" autocomplete="off" autocapitalize="characters"><button class="btn btn--secondary" type="submit">Apply</button></div>
      <p class="field__hint">Mockup tip: try <strong>WELCOME10</strong></p>
      <p class="field__error">${icon('alert')} That code isn’t valid or has expired.</p>
    </form>`;
  };

  /* ---- Mount ------------------------------------------------------------- */

  const mount = (slot, html) => {
    const el = document.querySelector(`[data-slot="${slot}"]`);
    if (el) el.outerHTML = html;
    return !!el;
  };

  const hasHeader = mount('header', S.tpl.header());
  mount('footer', S.tpl.footer());

  const overlays = document.createElement('div');
  overlays.innerHTML = (hasHeader ? S.tpl.mobileNav() + S.tpl.search() : '') + S.tpl.cartDrawer() + '<div class="toast-region" role="status" aria-live="polite" data-toasts></div>';
  document.body.append(...overlays.children);
})();
