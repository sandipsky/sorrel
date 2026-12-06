/* SORREL — Design system page
   Everything here reads the live CSS (tokens.css) so the documentation can't
   drift from the build: change a token and this page updates itself. */
(function () {
  const S = window.SORREL;
  const { $, $$ } = S;
  const root = getComputedStyle(document.documentElement);
  const token = (name) => root.getPropertyValue(name).trim();

  /* ---- Colour maths ------------------------------------------------------ */

  const probe = document.createElement('span');
  probe.hidden = true;
  document.body.append(probe);
  const toRgb = (value) => {
    probe.style.color = '';
    probe.style.color = value;
    const m = getComputedStyle(probe).color.match(/[\d.]+/g).map(Number);
    return { r: m[0], g: m[1], b: m[2], a: m[3] === undefined ? 1 : m[3] };
  };
  const over = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
  const lum = ({ r, g, b }) => {
    const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a, b) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  const hex = ({ r, g, b }) => ('#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')).toUpperCase();
  const grade = (n) => (n >= 7 ? ['AAA', ''] : n >= 4.5 ? ['AA', ''] : n >= 3 ? ['AA large', 'ds-grade--large'] : ['Fail', 'ds-grade--fail']);

  const INK = toRgb(token('--c-ink'));
  const PAPER = toRgb(token('--c-paper'));

  /* ---- Swatches ----------------------------------------------------------
     <div data-swatches="--c-white:White:Cards, inputs|--c-paper:Paper:Page background|…"> */

  $$('[data-swatches]').forEach((el) => {
    const items = el.dataset.swatches.split('|').map((s) => s.split(':'));
    el.style.setProperty('--n', items.length);
    el.innerHTML = items
      .map(([name, label, use]) => {
        const c = toRgb(token(name));
        const onInk = ratio(INK, c);
        const onPaper = ratio(PAPER, c);
        const fg = onInk >= onPaper ? 'var(--c-ink)' : 'var(--c-paper)';
        const best = Math.max(onInk, onPaper);
        return `<button class="ds-swatch" data-copy="var(${name})" title="Copy var(${name})">
          <span class="ds-swatch__chip" style="background:var(${name});color:${fg}">
            <span class="ds-swatch__aa">Aa</span><span class="ds-swatch__ratio">${best.toFixed(1)} · ${grade(best)[0]}</span>
          </span>
          <span class="ds-swatch__body">
            <span class="ds-swatch__name">${label}</span>
            <span class="ds-swatch__token">${name}</span>
            <span class="ds-swatch__hex">${hex(c)}</span>
            ${use ? `<span class="ds-swatch__use">${use}</span>` : ''}
          </span>
        </button>`;
      })
      .join('');
  });

  /* ---- Semantic aliases: fill in the resolved value ---------------------- */

  $$('[data-alias]').forEach((td) => {
    const c = toRgb(token(td.dataset.alias));
    const solid = c.a < 1 ? over(c, PAPER) : c;
    td.innerHTML = `<span class="ds-dot" style="background:var(${td.dataset.alias})"></span><code>${hex(solid)}${c.a < 1 ? ` · ${Math.round(c.a * 100)}%` : ''}</code>`;
  });

  /* ---- Contrast pairs ---------------------------------------------------- */

  $$('[data-contrast] tbody tr').forEach((tr) => {
    const [fgName, bgName] = tr.dataset.pair.split('/');
    const bg = toRgb(token(bgName));
    const fgRaw = toRgb(token(fgName));
    const fg = fgRaw.a < 1 ? over(fgRaw, bg) : fgRaw;
    const n = ratio(fg, bg);
    const [label, cls] = grade(n);
    tr.insertAdjacentHTML(
      'afterbegin',
      `<td><span class="ds-pair" style="background:var(${bgName});color:var(${fgName})">Aa</span></td>
       <td><code>${fgName}</code> on <code>${bgName}</code></td>`
    );
    tr.insertAdjacentHTML('beforeend', `<td class="num">${n.toFixed(2)} : 1</td><td><span class="ds-grade ${cls}">${label}</span></td>`);
  });

  /* ---- Type scale: measure each specimen as rendered --------------------- */

  const describeType = () =>
    $$('.ds-type').forEach((row) => {
      const sample = $('.ds-type__sample', row);
      const cs = getComputedStyle(sample);
      const size = parseFloat(cs.fontSize);
      const lh = cs.lineHeight === 'normal' ? '—' : (parseFloat(cs.lineHeight) / size).toFixed(2);
      const ls = cs.letterSpacing === 'normal' ? '0' : (parseFloat(cs.letterSpacing) / size).toFixed(3).replace(/0+$/, '').replace(/\.$/, '') + 'em';
      const family = cs.fontFamily.split(',')[0].replace(/"/g, '');
      $('[data-type-meta]', row).innerHTML = `<span>${family} ${cs.fontWeight}</span><span>${Math.round(size * 10) / 10}px / ${lh}</span><span>tracking ${ls}</span>`;
    });
  describeType();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(describeType);
  let rt;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(describeType, 120);
  });

  /* ---- Spacing scale ----------------------------------------------------- */

  const space = $('[data-space]');
  if (space)
    space.innerHTML = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32]
      .map((n) => `<li><span>--sp-${n}</span><span>${parseFloat(token(`--sp-${n}`)) * 16}px</span><i style="--w:var(--sp-${n})"></i></li>`)
      .join('');

  /* ---- Icons ------------------------------------------------------------- */

  const icons = $('[data-icons]');
  if (icons) {
    icons.innerHTML = S.iconNames.map((n) => `<button data-copy="${n}" title="Copy “${n}”">${S.icon(n)}<span>${n}</span></button>`).join('');
    const count = $('[data-icon-count]');
    if (count) count.textContent = S.iconNames.length;
  }

  /* ---- Product + line item specimens (use the real templates) ------------ */

  $$('[data-card]').forEach((el) => {
    const p = S.byId(el.dataset.card);
    if (p) el.innerHTML = S.tpl.productCard(p, { compact: el.hasAttribute('data-compact'), lazy: false });
  });
  $$('[data-line]').forEach((el) => {
    const [id, color, size, qty] = el.dataset.line.split('|');
    const t = document.createElement('template');
    t.innerHTML = S.tpl.lineItem({ id, color, size, qty: Number(qty) }, { mini: el.hasAttribute('data-mini') });
    // specimens must not edit the real bag
    $$('[data-key], [data-remove]', t.content).forEach((b) => {
      b.removeAttribute('data-key');
      b.removeAttribute('data-remove');
    });
    el.replaceWith(t.content);
  });
  $$('[data-ship-demo]').forEach((el) => (el.innerHTML = S.tpl.shipMeter(Number(el.dataset.shipDemo))));
  const totals = $('[data-totals-demo]');
  if (totals) totals.innerHTML = S.tpl.totals({ subtotal: 134, discount: 13.4, code: 'WELCOME10', shipping: 6, tax: 9.65, total: 136.25, count: 2 });

  /* ---- Copy to clipboard ------------------------------------------------- */

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-copy]');
    if (!b) return;
    const text = b.dataset.copy;
    const done = () => S.toast(`Copied <strong>${text}</strong>`, 1600);
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, done);
    else done();
  });

  /* ---- Live demos -------------------------------------------------------- */

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-demo-toast]');
    if (t) S.toast(t.dataset.demoToast);

    const load = e.target.closest('[data-demo-loading]');
    if (load) {
      load.classList.add('is-loading');
      setTimeout(() => load.classList.remove('is-loading'), 1600);
    }

    const play = e.target.closest('[data-demo-motion]');
    if (play) $('.ds-motion').classList.toggle('is-played');

    const seg = e.target.closest('.ds-main .segmented button');
    if (seg) $$('button', seg.parentElement).forEach((b) => b.setAttribute('aria-pressed', b === seg));

    const chip = e.target.closest('.ds-main button.chip[aria-pressed]');
    if (chip) chip.setAttribute('aria-pressed', chip.getAttribute('aria-pressed') !== 'true');
  });

  /* ---- Scroll-spy for the sidebar ---------------------------------------- */

  const links = $$('.ds-nav a');
  const byId = Object.fromEntries(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const spy = new IntersectionObserver(
    (entries) =>
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((a) => a.classList.remove('is-active'));
        const a = byId[en.target.id];
        if (a) {
          a.classList.add('is-active');
          if (window.innerWidth <= 1024) a.scrollIntoView({ block: 'nearest', inline: 'center' });
        }
      }),
    { rootMargin: '-20% 0px -70% 0px' }
  );
  $$('.ds-section[id], .ds-cover[id]').forEach((s) => spy.observe(s));
})();
