/* SORREL — Wishlist */
(function () {
  const S = window.SORREL;
  const { $ } = S;
  const grid = $('[data-wish-grid]');

  const card = (p) => {
    const size = p.sizes.find((s) => !p.soldOut.includes(s));
    return `<div class="wish-card">
      ${S.tpl.productCard(p, { compact: true, lazy: false })}
      <div class="wish-card__actions">
        ${
          p.isSoldOut
            ? `<button class="btn btn--secondary btn--sm" data-notify="${p.id}">Notify me</button>`
            : `<button class="btn btn--sm" data-quick-add="${p.id}" data-size="${size}">Add to bag${p.sizes.length > 1 ? ` · ${size}` : ''}</button>`
        }
        <button class="icon-btn icon-btn--sm icon-btn--bordered" data-wish="${p.id}" aria-label="Remove ${p.name} from wishlist" data-tip="Remove">${S.icon('close', 'icon--sm')}</button>
      </div>
    </div>`;
  };

  const render = () => {
    const list = S.wish.ids().map(S.byId).filter(Boolean);
    grid.innerHTML = list.map(card).join('');
    grid.classList.toggle('hide', !list.length);
    $('[data-wish-empty]').classList.toggle('hide', !!list.length);
    $('[data-wish-total]').textContent = list.length || '';
    // the trailing remove button should not read as "saved"
    grid.querySelectorAll('.wish-card__actions [data-wish]').forEach((b) => b.removeAttribute('aria-pressed'));
  };

  document.addEventListener('wish:change', render);
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-share]')) S.toast('Wishlist link copied to clipboard');
    if (e.target.closest('[data-notify]')) S.toast('We’ll email you when it’s back in stock.');
  });
  render();
})();
