/* SORREL — Payment verification / processing / declined (gateway hand-off) */
(function () {
  const S = window.SORREL;
  const { $, $$ } = S;
  const order = S.storage.read(S.storage.KEY.order, null);
  const params = new URLSearchParams(location.search);
  let timers = [];

  if (order) {
    $$('[data-amount]').forEach((el) => (el.textContent = S.money(order.totals.total)));
    $$('[data-last4]').forEach((el) => (el.textContent = order.last4));
  }

  const finish = () => {
    S.cart.clear(); // the order exists now — empty the bag
    location.href = 'order-confirmation.html';
  };

  const setState = (name, { auto = true } = {}) => {
    timers.forEach(clearTimeout);
    timers = [];
    $$('[data-state]').forEach((s) => (s.hidden = s.dataset.state !== name));
    $$('.pay__switch [data-set-state]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.setState === name));
    if (name === 'verify') setTimeout(() => $('[data-otp] input').focus(), 80);
    if (name === 'processing') {
      const auth = $('[data-progress="auth"]');
      const ord = $('[data-progress="order"]');
      auth.className = 'is-active';
      ord.className = '';
      if (!auto) return;
      timers.push(setTimeout(() => { auth.className = 'is-done'; ord.className = 'is-active'; }, 1400));
      timers.push(setTimeout(finish, 2800));
    }
    if (name === 'redirect' && auto) timers.push(setTimeout(() => setState('processing'), 2600));
  };

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-set-state]');
    // Clicking the switcher only previews a state; the real flow auto-advances.
    if (b) setState(b.dataset.setState, { auto: !b.closest('.pay__switch') });
    if (e.target.closest('[data-resend]')) S.toast('A new code is on its way.');
  });

  /* ---- One-time code: auto-advance, backspace, paste -------------------------- */
  const otp = $('[data-otp]');
  const boxes = $$('input', otp);
  otp.addEventListener('input', (e) => {
    const i = boxes.indexOf(e.target);
    e.target.value = e.target.value.replace(/\D/g, '').slice(-1);
    otp.classList.remove('is-invalid');
    if (e.target.value && boxes[i + 1]) boxes[i + 1].focus();
  });
  otp.addEventListener('keydown', (e) => {
    const i = boxes.indexOf(e.target);
    if (e.key === 'Backspace' && !e.target.value && boxes[i - 1]) boxes[i - 1].focus();
  });
  otp.addEventListener('paste', (e) => {
    e.preventDefault();
    const digits = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6).split('');
    digits.forEach((d, i) => (boxes[i].value = d));
    (boxes[digits.length] || boxes[5]).focus();
  });
  $('[data-otp-form]').addEventListener('submit', (e) => {
    e.preventDefault();
    if (boxes.some((b) => !b.value)) {
      otp.classList.add('is-invalid');
      (boxes.find((b) => !b.value) || boxes[0]).focus();
      return;
    }
    setState('processing');
  });

  /* ---- Resend countdown ------------------------------------------------------- */
  let left = 42;
  const timer = $('[data-timer]');
  setInterval(() => {
    left = Math.max(0, left - 1);
    timer.textContent = left ? `(0:${String(left).padStart(2, '0')})` : '';
  }, 1000);

  setState(params.get('state') || 'verify', { auto: !params.get('hold') });
})();
