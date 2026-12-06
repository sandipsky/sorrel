/* SORREL — Sign in / register / reset */
(function () {
  const S = window.SORREL;
  const { $, $$ } = S;
  const params = new URLSearchParams(location.search);
  const after = params.get('next') === 'checkout' ? 'checkout.html' : 'account.html';

  // Deep link: login.html#register opens the second tab
  if (location.hash === '#register') {
    const tab = $('[data-tab="register"]');
    if (tab) tab.click();
  }

  const login = $('[data-login]');
  if (login) {
    login.addEventListener('submit', (e) => {
      e.preventDefault();
      const err = $('[data-login-error]');
      err.hidden = true;
      if (!S.validate(login)) return;
      const btn = $('button[type=submit]', login);
      btn.classList.add('is-loading');
      setTimeout(() => {
        if ($('#li-pw').value === 'wrong') {
          btn.classList.remove('is-loading');
          err.hidden = false;
          $('#li-pw').focus();
          $('#li-pw').select();
        } else location.href = after;
      }, 700);
    });
  }

  const register = $('[data-register]');
  if (register) {
    const meter = $('[data-strength]');
    $('[data-strength-input]').addEventListener('input', (e) => {
      const v = e.target.value;
      const rules = { len: v.length >= 8, case: /[a-z]/.test(v) && /[A-Z]/.test(v), num: /\d/.test(v), sym: /[^A-Za-z0-9]/.test(v) };
      Object.entries(rules).forEach(([k, ok]) => $(`[data-rule="${k}"]`).classList.toggle('is-met', ok));
      meter.dataset.level = v ? Object.values(rules).filter(Boolean).length : 0;
    });
    register.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!S.validate(register)) return;
      $('button[type=submit]', register).classList.add('is-loading');
      setTimeout(() => (location.href = after), 700);
    });
  }

  $$('[data-social]').forEach((b) => b.addEventListener('click', () => S.toast(`${b.dataset.social} sign-in would open in a popup here.`)));

  const reset = $('[data-reset]');
  if (reset) {
    reset.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!S.validate(reset)) return;
      $('[data-reset-email]').textContent = $('#fp-email').value;
      $('[data-reset-step="request"]').hidden = true;
      $('[data-reset-step="sent"]').hidden = false;
    });
    $('[data-resend]').addEventListener('click', () => S.toast('Sent again — check your inbox.'));
  }
})();
