/* SORREL — Cart page */
(function () {
  const S = window.SORREL;
  const { $ } = S;

  const line = (l) => {
    const p = S.byId(l.id);
    const key = `${l.id}|${l.color}|${l.size}`;
    return `<article class="cart-line" data-line="${key}">
      <a class="media media--4x5" href="${p.url}"><img src="${p.thumb}" alt="${p.name}"></a>
      <div class="cart-line__info">
        <a class="cart-line__name" href="${p.url}">${p.name}</a>
        <p class="small muted">${S.colors[l.color].name} · Size ${l.size}</p>
        <p class="small muted">${S.money(p.price)} each${p.compareAt ? ` <s class="subtle">${S.money(p.compareAt)}</s>` : ''}</p>
        <p class="notice small"><span class="notice__dot"></span> In stock — ships in 1–2 days</p>
        <div class="cart-line__actions">
          <button class="link small" data-move-wish="${key}">Move to wishlist</button>
          <button class="link small" data-remove="${key}">Remove</button>
        </div>
      </div>
      <div class="qty" role="group" aria-label="Quantity for ${p.name}">
        <button data-qty="-1" data-key="${key}" aria-label="Decrease quantity" ${l.qty <= 1 ? 'disabled' : ''}>${S.icon('minus')}</button>
        <input type="text" inputmode="numeric" value="${l.qty}" aria-label="Quantity" readonly>
        <button data-qty="1" data-key="${key}" aria-label="Increase quantity">${S.icon('plus')}</button>
      </div>
      <p class="cart-line__total price">${S.money(p.price * l.qty)}</p>
    </article>`;
  };

  const render = () => {
    const items = S.cart.items();
    const t = S.cart.totals('standard');
    $('[data-cart-filled]').classList.toggle('hide', !items.length);
    $('[data-cart-empty]').classList.toggle('hide', !!items.length);
    if (!items.length) return;
    $('[data-cart-meter]').innerHTML = S.tpl.shipMeter(t.subtotal);
    $('[data-cart-lines]').innerHTML = items.map(line).join('');
    $('[data-promo]').innerHTML = S.tpl.promo();
    $('[data-totals]').innerHTML = S.tpl.totals(t, { method: 'standard' });
  };

  document.addEventListener('click', (e) => {
    const mv = e.target.closest('[data-move-wish]');
    if (mv) {
      const id = mv.dataset.moveWish.split('|')[0];
      if (!S.wish.has(id)) S.wish.toggle(id);
      S.cart.remove(mv.dataset.moveWish);
      S.toast(`Moved to your <a href="wishlist.html">wishlist</a>`);
    }
    const ex = e.target.closest('[data-express]');
    if (ex) S.toast(`${ex.dataset.express} would open here — the wallet sheet replaces the checkout form.`);
  });

  document.addEventListener('cart:change', render);
  render();
})();
