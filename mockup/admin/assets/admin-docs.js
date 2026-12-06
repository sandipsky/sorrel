/* SORREL ADMIN — documentation pages only
   Fills the live specimens on admin/design-system.html from the same helpers
   and data the admin screens use, so the two can't drift apart. */
(function () {
  const S = window.SORREL;
  const A = S.admin;
  const { $, $$, icon } = S;

  // Sidebar specimen: show what a current item looks like
  const orders = $('.adm-demo .adm-nav a[href="orders.html"]');
  if (orders) orders.setAttribute('aria-current', 'page');

  // Status pills, from the one tone map
  $$('[data-demo-pills]').forEach((el) => (el.innerHTML = el.dataset.demoPills.split(',').map(A.pill).join('')));

  // Header checkbox in its "some selected" state
  $$('[data-demo-indeterminate]').forEach((el) => (el.indeterminate = true));

  // Bar chart
  const chart = $('[data-demo-chart]');
  if (chart) {
    const days = ['23 Nov', '24 Nov', '25 Nov', '26 Nov', '27 Nov', '28 Nov', '29 Nov', '30 Nov', '1 Dec', '2 Dec', '3 Dec', '4 Dec', '5 Dec', '6 Dec'];
    const sales = [1840, 2120, 1690, 2380, 2950, 4870, 4210, 3320, 2460, 2210, 2740, 2580, 3160, 1920];
    A.barChart(chart, days.map((d, i) => [d, sales[i]]), { format: (v) => '$' + v.toLocaleString('en-US'), label: 'Net sales' });
  }

  // Compact list and media grid, from the catalogue
  const list = $('[data-demo-list]');
  if (list)
    list.innerHTML = S.products.slice(0, 3).map((p, i) => `<li><img class="adm-thumb" src="${p.thumb}" alt="" loading="lazy" width="40" height="50"><span class="grow"><a class="adm-link" href="product.html?id=${p.id}">${p.name}</a><small class="muted">${p.category}</small></span>${i === 2 ? '<span class="status status--danger">Sold out</span>' : `<span class="status status--warning">${i * 3 + 2} left</span>`}</li>`).join('');
  const media = $('[data-demo-media]');
  if (media)
    media.innerHTML = S.products.slice(0, 4).map((p, i) => `<div class="adm-media__item"><img src="${p.thumb}" alt="" loading="lazy">${i === 0 ? '<span class="badge">Cover</span>' : ''}</div>`).join('') +
      `<button type="button" class="adm-media__add">${icon('plus')}<span>Add image</span></button>`;
})();
