/* SORREL — Account: section switching via tabs + URL hash (account.html#orders) */
(function () {
  const S = window.SORREL;
  const { $ } = S;

  const show = (name) => {
    const tab = $(`.account__nav [data-tab="${name}"]`);
    if (tab) tab.click();
  };
  if (location.hash) show(location.hash.slice(1));
  window.addEventListener('hashchange', () => show(location.hash.slice(1)));

  $('.account__nav').addEventListener('tab:change', (e) => history.replaceState(null, '', `#${e.detail}`));

  document.addEventListener('click', (e) => {
    const go = e.target.closest('[data-goto]');
    if (go) {
      e.preventDefault();
      show(go.dataset.goto);
      window.scrollTo({ top: $('#account').getBoundingClientRect().top + window.scrollY - 100, behavior: 'smooth' });
    }
  });
})();
