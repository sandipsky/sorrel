/* SORREL — Icon set
   24×24 grid, 1.5px stroke, round caps. Geometry follows the Feather/Lucide
   conventions (MIT) so you can swap in `lucide-react` 1:1 in the React build.
   Usage:  <svg class="icon"><use href="#i-bag"/></svg>   or   SORREL.icon('bag') */
(function () {
  const S = (window.SORREL = window.SORREL || {});

  const paths = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.6-3.8 3.7-6 7.5-6s6.900 2.200 7.500 6"/>',
    heart: '<path d="M20.4 5.1a5 5 0 0 0-7.1 0L12 6.400l-1.300-1.300a5 5 0 0 0-7.100 7.100L12 20.600l8.400-8.400a5 5 0 0 0 0-7.100z"/>',
    bag: '<path d="M5.500 8h13l1 12.500h-15z"/><path d="M9 8V6.500a3 3 0 0 1 6 0V8"/>',
    menu: '<path d="M3 7h18M3 12h18M3 17h18"/>',
    close: '<path d="m5 5 14 14M19 5 5 19"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'chevron-up': '<path d="m6 15 6-6 6 6"/>',
    'chevron-right': '<path d="m9 6 6 6-6 6"/>',
    'chevron-left': '<path d="m15 6-6 6 6 6"/>',
    'arrow-right': '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    'arrow-left': '<path d="M20 12H4m6-6-6 6 6 6"/>',
    'arrow-up-right': '<path d="M7 17 17 7M8 7h9v9"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    check: '<path d="m4.500 12.500 5 5 10-11"/>',
    'check-circle': '<circle cx="12" cy="12" r="9"/><path d="m8 12.300 2.800 2.800L16 9.500"/>',
    'x-circle': '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.600v.1"/>',
    alert: '<path d="M12 3.500 2.500 20h19z"/><path d="M12 10v4.500M12 17.200v.1"/>',
    truck: '<path d="M2 6h11.500v10.500H2zM13.500 9.500H18l3.500 3.500v3.500h-8z"/><circle cx="6.500" cy="17.500" r="2"/><circle cx="17" cy="17.500" r="2"/>',
    returns: '<path d="M3.500 9.500h12a5 5 0 0 1 0 10H9"/><path d="m7.500 5.500-4 4 4 4"/>',
    lock: '<rect x="4.500" y="10.500" width="15" height="10" rx="1"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3"/>',
    shield: '<path d="M12 3 4.500 6v5.500c0 4.500 3.100 8 7.500 9.500 4.400-1.500 7.500-5 7.500-9.500V6z"/><path d="m9 12 2.200 2.200L15.200 10"/>',
    ruler: '<path d="m15.500 2.500 6 6-13 13-6-6z"/><path d="m12 6 2 2M9 9l2 2M6 12l2 2"/>',
    star: '<path d="m12 3 2.700 5.800 6.300.800-4.600 4.400 1.200 6.300L12 17.200 6.400 20.300l1.200-6.300L3 9.600l6.300-.800z"/>',
    sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    'grid-2': '<rect x="4" y="4" width="6.500" height="16"/><rect x="13.500" y="4" width="6.500" height="16"/>',
    'grid-3': '<rect x="3.500" y="4" width="4" height="16"/><rect x="10" y="4" width="4" height="16"/><rect x="16.500" y="4" width="4" height="16"/>',
    'grid-4': '<path d="M4 4v16M9.300 4v16M14.700 4v16M20 4v16" stroke-width="3" stroke-linecap="butt"/>',
    trash: '<path d="M4 7h16M9.500 7V4.500h5V7M6.500 7l.8 13h9.400l.8-13M10 11v5.500M14 11v5.500"/>',
    card: '<rect x="2.500" y="5" width="19" height="14" rx="1.500"/><path d="M2.500 10h19M6 15h4"/>',
    pin: '<path d="M12 21.500s-7-6.300-7-11.500a7 7 0 0 1 14 0c0 5.200-7 11.500-7 11.500z"/><circle cx="12" cy="10" r="2.500"/>',
    package: '<path d="M12 2.500 3.500 7v10l8.500 4.500 8.500-4.500V7z"/><path d="M3.500 7 12 11.500 20.500 7M12 11.500v10M7.700 4.800l8.600 4.500"/>',
    mail: '<rect x="2.500" y="5" width="19" height="14" rx="1"/><path d="m3 6 9 7 9-7"/>',
    phone: '<path d="M5 3.500h4l1.500 4.500-2.300 1.500a12 12 0 0 0 6.300 6.300l1.500-2.300 4.500 1.500v4c0 .800-.700 1.500-1.500 1.500A16.500 16.500 0 0 1 3.500 5c0-.800.700-1.500 1.500-1.500z"/>',
    chat: '<path d="M4 5h16v11.500h-8.500L7 20.500v-4H4z"/>',
    eye: '<path d="M2 12s3.600-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="2.800"/>',
    'eye-off': '<path d="M9.900 5.800A9.500 9.500 0 0 1 12 5.500c6.400 0 10 6.500 10 6.500a17 17 0 0 1-2.600 3.400M6.200 7.200A16.500 16.500 0 0 0 2 12s3.600 6.500 10 6.500c1.700 0 3.200-.400 4.500-1.100M3.500 3.500l17 17"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.500 2.600 3.800 5.600 3.800 9s-1.300 6.400-3.800 9c-2.500-2.600-3.800-5.600-3.800-9S9.500 5.600 12 3z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.300l3.300 2"/>',
    leaf: '<path d="M4.500 19.500c0-9 5-14.500 15-15 .5 10-5 15-14 15z"/><path d="M4.500 19.500 13 11"/>',
    scissors: '<circle cx="6" cy="6.500" r="2.800"/><circle cx="6" cy="17.500" r="2.800"/><path d="M20.500 4.500 8.200 15.600M8.200 8.400 20.500 19.500"/>',
    gift: '<path d="M3.500 8.500h17v4h-17zM5 12.500h14v8H5zM12 8.500v12"/><path d="M12 8.500C10 8.500 7.500 7.500 7.500 5.500S10.500 3 12 8.500zm0 0c2 0 4.500-1 4.500-3S13.500 3 12 8.500z"/>',
    store: '<path d="M4 9.500V20h16V9.500M2.500 9.500 4.500 4h15l2 5.500a3.200 3.200 0 0 1-6.300 0 3.200 3.200 0 0 1-6.400 0 3.200 3.200 0 0 1-6.300 0zM9.500 20v-5.500h5V20"/>',
    logout: '<path d="M9.500 4H4.500v16h5M10 12h10.500M16.500 8l4 4-4 4"/>',
    edit: '<path d="M4 20h4L19.500 8.500l-4-4L4 16z"/><path d="m13.500 6.500 4 4"/>',
    copy: '<rect x="8.500" y="8.500" width="12" height="12" rx="1"/><path d="M15.500 8.500v-5h-12v12h5"/>',
    share: '<path d="M12 3v12.500M7.500 7.500 12 3l4.500 4.500M5 12.500v8h14v-8"/>',
    expand: '<path d="M4 9.500V4h5.500M20 9.500V4h-5.500M4 14.500V20h5.500M20 14.500V20h-5.500"/>',
    download: '<path d="M12 3.500V16M7.500 11.500 12 16l4.500-4.500M4.500 20.500h15"/>',
    instagram: '<rect x="3.500" y="3.500" width="17" height="17" rx="4.500"/><circle cx="12" cy="12" r="3.800"/><path d="M17.200 6.800v.1"/>',
    pinterest: '<circle cx="12" cy="12" r="9"/><path d="M10 20.500 12.300 10M9 13.500c-1.800-3 0-6 3.200-6 2.800 0 4.300 2 3.800 4.500-.500 2.600-2.500 4-4.300 3"/>',
    tiktok: '<path d="M14 3.500v11.300a3.700 3.700 0 1 1-3.700-3.700"/><path d="M14 3.500c.300 2.600 2 4.300 4.500 4.500"/>',
    asterisk: '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9"/>',
    hanger: '<path d="M12 8.500V7.300a2.300 2.300 0 1 0-2.300-2.300"/><path d="M12 8.500 2.500 15.500v2.500h19v-2.500z"/>',
    sparkle: '<path d="M12 3c.600 5 3.500 8 9 9-5.500 1-8.400 4-9 9-.600-5-3.500-8-9-9 5.500-1 8.400-4 9-9z"/>',
    wallet: '<path d="M3.500 6.500h15.500v13H3.500zM3.500 6.500l11-3v3"/><path d="M15 13h4"/>',
    cash: '<rect x="2.500" y="6" width="19" height="12" rx="1"/><circle cx="12" cy="12" r="2.700"/><path d="M6 9.500v5M18 9.500v5"/>',
    bank: '<path d="M3 9.500 12 4l9 5.500M4.500 9.500h15M6 9.500v8M10 9.500v8M14 9.500v8M18 9.500v8M3.500 20h17M4.500 17.500h15"/>',
    zoom: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.600-3.600M11 8v6M8 11h6"/>',
    filter: '<path d="M3.500 5h17l-6.500 8v5.500l-4 2V13z"/>',
    more: '<circle cx="5" cy="12" r="1.100"/><circle cx="12" cy="12" r="1.100"/><circle cx="19" cy="12" r="1.100"/>',
    home: '<path d="m3.500 10.500 8.500-7 8.500 7V20.500h-6v-6h-5v6h-6z"/>',
    bell: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 2h-15zM10 20.500a2 2 0 0 0 4 0"/>',
  };

  S.iconNames = Object.keys(paths);
  S.icon = (name, cls = '') => `<svg class="icon ${cls}" aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`;

  const sprite = document.createElement('div');
  sprite.hidden = true;
  sprite.innerHTML =
    '<svg xmlns="http://www.w3.org/2000/svg">' +
    Object.entries(paths).map(([n, p]) => `<symbol id="i-${n}" viewBox="0 0 24 24">${p}</symbol>`).join('') +
    '</svg>';
  (document.body || document.documentElement).prepend(sprite);
})();
