// Liquid glass, on both pages. Buttons get real refraction: a displacement map
// drawn to their size bends what is behind the rim. Pop-ups and the input box
// are frosted only, so their text stays easy to read.
(() => {
  if (window.__dsGlass) return;
  window.__dsGlass = true;

  const LIQUID = [
    'button[aria-label="回到底部"]',
    '.ds-button--circle.ds-button--outlinedNeutral',
  ].join(',');
  const FROST = [
    '#ds-plus-menu', '#ds-reply', '.ds-dropdown-menu',
    // a menu with a search field is a popup holding a second role=menu: one sheet, not two
    '[data-menu-popup]', '[role="menu"]:not([data-menu-popup] *)',
    '.ds-modal-content', '[data-selection-action-bar]', '[class*="bRhRbq_panel"]',
  ].join(',');
  const BOX = ['.ds-composer-card', '[data-ds-composer]'].join(',');
  // Small buttons on flat ground, where there is nothing to refract: the folded
  // sidebar (both pages) and the chosen side of the 聊天 / Agent switch.
  const BEAD = [
    '#ds-mode-switch button[aria-pressed="true"]',
  ].join(',');

  const style = document.createElement('style');
  style.textContent = `
    :is(${LIQUID}) {
      background: rgba(255,255,255,.34) !important;
      border: 0 !important;
      box-shadow: inset 0 1px 1px rgba(255,255,255,.95), inset 0 -1px 1px rgba(255,255,255,.55), inset 0 0 0 .5px rgba(255,255,255,.7), 0 0 0 .5px rgba(40,36,32,.14), 0 6px 18px rgba(40,36,32,.14) !important;
      transition: transform .45s cubic-bezier(.3,1.9,.45,1), left .25s ease !important;
    }
    :is(${LIQUID}) > .ds-button__background { background: transparent !important; }
    :is(${FROST}) {
      background: rgba(250,249,245,.86) !important;
      -webkit-backdrop-filter: blur(30px) saturate(1.8);
      backdrop-filter: blur(30px) saturate(1.8);
      box-shadow: inset 0 1px 0 rgba(255,255,255,.9), 0 0 0 .5px rgba(40,36,32,.14), 0 12px 32px rgba(40,36,32,.16) !important;
    }
    :is(${BOX}) {
      background: rgba(255,255,255,.66) !important;
      -webkit-backdrop-filter: blur(20px) saturate(1.8);
      backdrop-filter: blur(20px) saturate(1.8);
      box-shadow: inset 0 1px 0 #fff, 0 0 0 .5px rgba(40,36,32,.14), 0 8px 26px rgba(40,36,32,.09) !important;
    }
    :is(${BEAD}) {
      border: 0 !important;
      border-radius: 999px !important;
      corner-shape: round !important;
      background-color: rgba(255,255,255,.06) !important;
      box-shadow: 0 2px 6px rgba(40,36,32,.10), 0 6px 14px rgba(40,36,32,.07) !important;
      transition: scale .5s cubic-bezier(.3,1.9,.45,1), translate .5s cubic-bezier(.3,1.9,.45,1) !important;
      -webkit-app-region: no-drag;
    }
    :is(${BEAD}) > .ds-button__background { background: transparent !important; }
    #ds-mode-switch {
      border-radius: 999px !important;
      background: rgba(40,36,32,.05) !important;
      box-shadow: inset 0 1px 2px rgba(40,36,32,.1), 0 0 0 .5px rgba(40,36,32,.07) !important;
    }
    /* the rows around the last rail buttons would cut their shadow square */
    [data-sidebar-collapsed="true"] [class*="sidebarCol"] :is(div:has(> button), div:has(> div > button), div:has(> span > button)) { overflow: visible !important; }
    [data-sidebar-collapsed="true"] [class*="sidebarCol"] button[aria-label="批量选择"] { display: none !important; }
    body[data-ds-dark-theme] :is(${LIQUID}) { background: rgba(70,68,64,.34) !important; box-shadow: inset 0 1px 1px rgba(255,255,255,.22), inset 0 0 0 .5px rgba(255,255,255,.12), 0 6px 18px rgba(0,0,0,.4) !important; }
    body[data-ds-dark-theme] :is(${FROST}) { background: rgba(38,37,35,.86) !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.1), 0 0 0 .5px rgba(255,255,255,.14), 0 12px 32px rgba(0,0,0,.5) !important; }
    body[data-ds-dark-theme] :is(${BOX}) { background: rgba(44,42,40,.66) !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.1), 0 0 0 .5px rgba(255,255,255,.12) !important; }
  `;
  document.head.appendChild(style);

  const NS = 'http://www.w3.org/2000/svg';
  const defs = document.createElementNS(NS, 'svg');
  defs.setAttribute('width', '0');
  defs.setAttribute('height', '0');
  defs.setAttribute('aria-hidden', 'true');
  defs.style.position = 'absolute';
  document.body.appendChild(defs);

  // Red and green hold how far to look sideways and up-down: nothing in the
  // middle, most at the very edge, pointing out from the rounded rectangle.
  function lensMap(w, h, r, bezel) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const px = x + 0.5 - w / 2;
        const py = y + 0.5 - h / 2;
        const qx = Math.abs(px) - (w / 2 - r);
        const qy = Math.abs(py) - (h / 2 - r);
        let depth;
        let nx = 0;
        let ny = 0;
        if (qx > 0 && qy > 0) {
          const len = Math.hypot(qx, qy);
          depth = r - len;
          nx = qx / len;
          ny = qy / len;
        } else if (qx > qy) {
          depth = r - qx;
          nx = 1;
        } else {
          depth = r - qy;
          ny = 1;
        }
        const t = Math.max(0, 1 - Math.max(0, depth) / bezel);
        const i = (y * w + x) * 4;
        image.data[i] = 128 + Math.sign(px) * nx * t * t * 127;
        image.data[i + 1] = 128 + Math.sign(py) * ny * t * t * 127;
        image.data[i + 2] = 128;
        image.data[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    return canvas.toDataURL();
  }

  const made = new Map();
  function filterFor(w, h, r) {
    const key = `ds-lens-${w}-${h}-${r}`;
    if (made.has(key)) return key;
    const bezel = Math.max(6, Math.min(16, Math.min(w, h) / 2));
    const make = (tag, attrs) => {
      const node = document.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
      return node;
    };
    const filter = make('filter', { id: key, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' });
    filter.append(
      make('feImage', { href: lensMap(w, h, r, bezel), x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'map' }),
      make('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: 0.8, result: 'soft' }),
      make('feDisplacementMap', { in: 'soft', in2: 'map', scale: Math.round(bezel * 1.8), xChannelSelector: 'R', yChannelSelector: 'G' }),
    );
    defs.appendChild(filter);
    made.set(key, true);
    return key;
  }

  // The surface of the glass, after the lens shader in the Bruno preview: a
  // faint fill, a bright rim at the top left and bottom right, a soft glow just
  // inside it and a hair of shade on the very edge.
  const skins = new Map();
  function skinFor(w, h, r, dark) {
    const key = `${w}x${h}x${r}x${dark}`;
    if (skins.has(key)) return skins.get(key);
    const k = window.devicePixelRatio || 2;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * k);
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(canvas.width, canvas.height);
    const clamp = (v) => Math.max(0, Math.min(1, v));
    const tone = dark ? 1 : 0;
    const mix = (a, b, t) => a + (b - a) * t;
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const px = (x + 0.5) / k - w / 2;
        const py = (y + 0.5) / k - h / 2;
        const qx = Math.abs(px) - (w / 2 - r);
        const qy = Math.abs(py) - (h / 2 - r);
        const ox = Math.max(qx, 0);
        const oy = Math.max(qy, 0);
        const sd = Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r;
        let nx = ox * Math.sign(px);
        let ny = oy * Math.sign(py);
        if (!ox && !oy) { nx = qx > qy ? Math.sign(px) : 0; ny = qx > qy ? 0 : Math.sign(py); }
        const len = Math.hypot(nx, ny) || 1;
        const lit = Math.abs((nx / len) * -0.5 + (ny / len) * -0.86) ** 3;
        const rim = clamp(1 - Math.abs(sd + 0.7) / 0.9) * mix(0.3, 0.9, lit) + Math.exp(sd / 2.2) * 0.22 * lit;
        const white = clamp(mix(0.14, 0.05, tone) + rim);
        const shade = clamp(1 - Math.abs(sd) / 0.6) * mix(0.2, 0.34, tone);
        const a = shade + white * (1 - shade);
        const i = (y * canvas.width + x) * 4;
        const c = a ? (white * (1 - shade) * 255) / a : 0;
        image.data[i] = image.data[i + 1] = image.data[i + 2] = c;
        image.data[i + 3] = 255 * a * clamp(0.5 - sd * k);
      }
    }
    ctx.putImageData(image, 0, 0);
    const url = canvas.toDataURL();
    skins.set(key, url);
    return url;
  }
  function paint(el, w, h) {
    const dark = document.body.hasAttribute('data-ds-dark-theme');
    const value = `url("${skinFor(w, h, Math.min(w, h) / 2, dark)}")`;
    if (el.__dsSkin === value) return;
    el.__dsSkin = value;
    el.style.setProperty('background-image', value, 'important');
    el.style.setProperty('background-size', '100% 100%', 'important');
  }

  // Phone-like: it swells when pressed, leans after the pointer and springs back. Uses scale / translate, not transform,
  // which some of these buttons already need for centring.
  const soft = (v, limit) => (limit * v) / (Math.abs(v) + limit * 3);
  let held = null;
  const beadOf = (e) => e.target.closest && e.target.closest(`:is(${BEAD}, ${LIQUID})`);
  const release = () => {
    if (!held) return;
    held.el.style.scale = '';
    held.el.style.translate = '';
    held = null;
  };
  addEventListener('pointerdown', (e) => {
    const el = beadOf(e);
    if (!el) return;
    held = { el, x: e.clientX, y: e.clientY };
    el.style.scale = '1.09';
  }, true);
  addEventListener('pointermove', (e) => {
    if (held) {
      const dx = e.clientX - held.x;
      const dy = e.clientY - held.y;
      const sx = soft(Math.abs(dx), 0.5) * 0.5;
      const sy = soft(Math.abs(dy), 0.5) * 0.5;
      held.el.style.scale = `${1.09 + sx - sy} ${1.09 + sy - sx}`;
      held.el.style.translate = `${soft(dx, 12)}px ${soft(dy, 12)}px`;
    }
  }, true);
  addEventListener('pointerup', release, true);
  addEventListener('pointercancel', release, true);

  function dress() {
    for (const el of document.querySelectorAll(BEAD)) {
      if (el.offsetWidth && el.offsetHeight) paint(el, el.offsetWidth, el.offsetHeight);
    }
    // the side of the switch that is no longer chosen goes plain again
    for (const el of document.querySelectorAll('#ds-mode-switch button[aria-pressed="false"]')) {
      if (!el.__dsSkin) continue;
      el.__dsSkin = null;
      el.style.removeProperty('background-image');
      el.style.backdropFilter = '';
    }
    // refraction only where there is content behind to bend
    for (const el of document.querySelectorAll(LIQUID)) {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (!w || !h || w > 420 || h > 420) continue;
      const r = Math.round(Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2));
      const value = `url(#${filterFor(w, h, r)}) saturate(1.7) brightness(1.03)`;
      if (el.style.backdropFilter !== value) el.style.backdropFilter = value;
    }
  }
  dress();
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; dress(); });
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'data-sidebar-collapsed'] });
  setInterval(dress, 600);
})();

// The sidebar as one sheet of frosted glass lying on the window's plain cream
// background, on both pages. Folding is that same sheet (#ds-plate) changing
// shape, from the card to the capsule, in step with the width the page
// animates. The ground is a flat colour, so there is nothing to blur: the look
// is all in the edge, the shade and the frost.
(() => {
  if (window.__dsPlate) return;
  const chat = location.hostname === 'chat.deepseek.com';
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;

  // Frost: fine grain over large, very faint patches of a slightly different
  // tone, so the sheet has depth without any top-to-bottom change. Tiles.
  const SIDE = 384;
  function frostTile(light) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = SIDE;
    const c = tile.getContext('2d');
    const px = c.createImageData(SIDE, SIDE);
    // always the same tile, so both pages wear the same sheet
    let seed = 20261223;
    const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const cells = (n) => Array.from({ length: n * n }, random);
    const layers = [[2, cells(2), 0.6], [5, cells(5), 0.4]];
    const ease = (t) => t * t * (3 - 2 * t);
    const at = (n, v, x, y) => {
      const fx = (x / SIDE) * n, fy = (y / SIDE) * n, ix = Math.floor(fx), iy = Math.floor(fy), tx = ease(fx - ix), ty = ease(fy - iy);
      const get = (i, j) => v[((j % n) * n) + (i % n)];
      return mix(mix(get(ix, iy), get(ix + 1, iy), tx), mix(get(ix, iy + 1), get(ix + 1, iy + 1), tx), ty);
    };
    for (let y = 0, i = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++, i += 4) {
      const patch = layers.reduce((sum, [n, v, k]) => sum + at(n, v, x, y) * k, 0) - 0.5;
      const v = patch * (light ? 5.5 : 5) + (random() + random() - 1) * (light ? 19 : 14);
      const ink = v < 0 ? (light ? [112, 94, 60] : [0, 0, 0]) : [255, 255, 255];
      px.data[i] = ink[0]; px.data[i + 1] = ink[1]; px.data[i + 2] = ink[2];
      px.data[i + 3] = Math.abs(v) * (v < 0 || !light ? 1.5 : 5);
    }
    c.putImageData(px, 0, 0);
    return tile.toDataURL();
  }

  const G = 'html[data-ds-glass] body';
  const style = document.createElement('style');
  style.textContent = `
    /* same cream as the window behind them, which has to show the sheet */
    ${G} [class*="pI_x6G_frame"], ${G} [class*="wSkVaW_root"][class] { background: transparent !important; }
    #ds-plate { position: fixed; z-index: -1; pointer-events: none; display: none; box-sizing: border-box;
      background: url(${frostTile(true)}) 0 0 / 192px 192px, rgb(244,242,234);
      box-shadow: inset 0 1px 0 #fff, inset 0 0 0 1px rgba(255,255,255,.75),
        0 0 0 .5px rgba(50,44,38,.16), 0 1px 2px rgba(50,44,38,.07), 0 4px 10px rgba(50,44,38,.06), 0 14px 34px rgba(50,44,38,.09); }
    html[data-ds-glass] #ds-plate { display: block; }
    body[data-ds-dark-theme] #ds-plate {
      background: url(${frostTile(false)}) 0 0 / 192px 192px, rgba(255,255,255,.07);
      box-shadow: inset 0 1px 0 rgba(255,255,255,.17), inset 0 0 0 1px rgba(255,255,255,.055),
        0 0 0 .5px rgba(0,0,0,.6), 0 1px 2px rgba(0,0,0,.3), 0 4px 10px rgba(0,0,0,.22), 0 14px 34px rgba(0,0,0,.3); }
    @media (prefers-reduced-transparency: reduce) { html body #ds-plate { background: var(--dsw-alias-bg-layer-1); } }

    /* the fade under the composer would cut the sheet's shadow off in a straight line */
    ${G} [class*="wSkVaW_composerSeat"][class] { background-size: calc(100% - 28px) 100% !important; background-position: 100% 0 !important; background-repeat: no-repeat !important; }

    /* what used to be painted on the card */
    ${G} [class*="pI_x6G_frame"] [class*="sidebarCol"][class], ${G} [data-ds-side][data-ds-side] { background: transparent !important; box-shadow: none !important; }
    ${G} [class*="sidebarCol"] [class*="hHd-Xa_root"][class], ${G} [data-ds-side] > div { background: transparent !important; }
    ${G} [class*="bhn1Oq_sectionHeader"][class], ${G} [data-ds-side] .f3d18f6a { background: transparent !important; box-shadow: none !important; position: static !important; }
    ${G} [class*="hHd-Xa_scrollFade"][class], ${G} [data-ds-side] ._1d72f01 { display: none !important; }
    ${G} [class*="hHd-Xa_scrollArea"] { -webkit-mask-image: linear-gradient(#000 calc(100% - 24px), transparent); }
    ${G} :not([data-sidebar-collapsed="true"]) > [class*="sidebarCol"] button[class*="hHd-Xa_newSession"], ${G} [data-ds-side] [data-ds-newchat][data-ds-newchat] { background: rgba(255,255,255,.78) !important; box-shadow: 0 0 0 .5px rgba(50,44,38,.14), 0 1px 2px rgba(50,44,38,.05) !important; }
    ${G}[data-ds-dark-theme] :not([data-sidebar-collapsed="true"]) > [class*="sidebarCol"] button[class*="hHd-Xa_newSession"], ${G}[data-ds-dark-theme] [data-ds-side] [data-ds-newchat][data-ds-newchat] { background: rgba(255,255,255,.08) !important; box-shadow: 0 0 0 .5px rgba(255,255,255,.08) !important; }
    ${G} { --dsw-specific-sidebar-nav-item-hover: rgba(50,44,38,.07) !important; --dsw-specific-sidebar-nav-item-active: rgba(50,44,38,.09) !important; --dsw-specific-sidebar-nav-item-active-accent: rgba(50,44,38,.09) !important; }
    ${G}[data-ds-dark-theme] { --dsw-specific-sidebar-nav-item-hover: rgba(255,255,255,.07) !important; --dsw-specific-sidebar-nav-item-active: rgba(255,255,255,.10) !important; --dsw-specific-sidebar-nav-item-active-accent: rgba(255,255,255,.10) !important; }
    /* small grey words need more ink on the lighter sheet */
    ${G}:not([data-ds-dark-theme]) [class*="sidebarCol"], ${G}:not([data-ds-dark-theme]) [data-ds-side] { --dsw-alias-label-tertiary: rgb(108,101,90) !important; --dsw-alias-label-caption: rgb(108,101,90) !important; --dsw-alias-label-secondary: rgb(98,91,81) !important; }
    ${G}[data-ds-dark-theme] [class*="sidebarCol"], ${G}[data-ds-dark-theme] [data-ds-side] { --dsw-alias-label-tertiary: rgb(174,171,165) !important; --dsw-alias-label-caption: rgb(174,171,165) !important; --dsw-alias-label-secondary: rgb(186,183,177) !important; }

    /* while it changes shape the sheet does the clipping, not the column */
    ${G}[data-ds-morph] [class*="pI_x6G_frame"] [class*="sidebarCol"][class], ${G}[data-ds-morph] [data-ds-side][data-ds-side] { overflow: visible !important; }
    /* dsh slides the rail's icons in; here they fade in on the sheet, already in place */
    ${G} [data-sidebar-collapsed="true"] [class*="sidebarCol"] [class*="hHd-Xa_"] { animation: none !important; transition: none !important; }
    ${G} [data-ds-pill] * { transition: none !important; }
    ${G}[data-ds-morph] [data-ds-rail] { opacity: 0 !important; transition: none !important; }
  `;
  document.head.appendChild(style);
  const plate = document.createElement('div');
  plate.id = 'ds-plate';
  document.body.appendChild(plate);

  const KEY = 'ds-plate-capsule';
  let pill = chat ? { x: 15, y: 11, w: 42, h: 114 } : { x: 22, y: 50, w: 44, h: 284 };
  try { pill = JSON.parse(localStorage.getItem(KEY)) || pill; } catch { /* first run */ }
  let card = null;
  let p = 0;
  let icons = 0;      // how far the capsule's icons are in
  let lensOn = false;
  let landed = 0;     // when the sheet last came to rest
  let last = 0;
  let written = '';
  let touched = null; // the element holding our inline styles

  const column = () => document.querySelector(chat ? '[data-ds-side]' : '[class*="pI_x6G_frame"] > [class*="sidebarCol"], [class*="pI_x6G_frame"] [class*="sidebarCol"]');
  function measure(el) {
    const r = el.getBoundingClientRect();
    if (chat) {
      const full = parseFloat(document.documentElement.style.getPropertyValue('--ds-side-w')) || 256;
      if (r.width >= full - 0.5) { card = { x: r.x, y: r.y, w: r.width, h: r.height }; return 0; }
      card = { x: 16, y: 0, w: full, h: r.height };
      if (r.width > 0.5) return clamp(1 - r.width / full);
      const own = document.querySelector('[data-ds-pill]')?.getBoundingClientRect();
      return own && own.width > 0 && own.right > 0 && own.left < 120 ? 1 : -1;
    }
    const frame = el.closest('[class*="pI_x6G_frame"]');
    const folded = frame.getAttribute('data-sidebar-collapsed') === 'true';
    const moving = frame.hasAttribute('data-animating');
    if (r.width < 40) return -1;
    if (!folded && !moving) { card = { x: r.x, y: r.y, w: r.width, h: r.height }; return 0; }
    card = { x: 16, y: r.y, w: Math.max(card ? card.w : 256, r.width), h: r.height };
    return folded && !moving ? 1 : clamp((card.w - r.width) / (card.w - 56));
  }
  const release = () => {
    if (!touched) return;
    for (const k of ['width', 'min-width', 'opacity', 'clip-path', 'transition', 'transform', 'translate']) touched.style.removeProperty(k);
    touched = null;
  };
  const put = (el, k, v) => { if (el.style.getPropertyValue(k) !== v) el.style.setProperty(k, v, 'important'); };

  function place(now) {
    const root = document.documentElement;
    const el = column();
    const next = el ? measure(el) : -1;
    if (next < 0 || !card) {
      if (root.hasAttribute('data-ds-glass')) root.removeAttribute('data-ds-glass');
      document.body.removeAttribute('data-ds-morph');
      release();
      written = '';
      return false;
    }
    const dt = Math.min(50, now - last || 16);
    last = now;
    if (next !== p) landed = now;
    p = next;
    const resting = (p === 0 || p === 1) && now - landed > 90;

    // the icons come last on the way in and leave first on the way out
    const allowed = smooth(0.8, 1, p);
    if (p > 0.97 && (lensOn || now - landed > 450)) icons = Math.min(1, icons + dt / 140);
    icons = Math.min(icons, allowed);

    const box = { x: mix(card.x, pill.x, p), y: mix(card.y, pill.y, p), w: mix(card.w, pill.w, p), h: mix(card.h, pill.h, p) };
    const r = mix(16, pill.w / 2, p);
    const corner = `superellipse(${mix(1.5, 1, p).toFixed(3)})`;
    const key = [box.x, box.y, box.w, box.h, r].map((v) => v.toFixed(2)).join();
    if (key !== written) {
      written = key;
      Object.assign(plate.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px`, borderRadius: `${r}px`, cornerShape: corner });
    }
    if (!root.hasAttribute('data-ds-glass')) root.setAttribute('data-ds-glass', '');

    const canvas = document.getElementById('ds-lens-canvas');
    if (canvas) canvas.style.opacity = icons;
    document.body.toggleAttribute('data-ds-morph', !resting || (p === 1 && icons < 0.02));

    const inner = chat ? el.querySelector(':scope > div:not([data-ds-rail])') : el.querySelector('[class*="hHd-Xa_root"]');
    if (touched && touched !== inner) release();
    if (!inner) return !resting;
    // the button is renamed at once, but the rail's bigger buttons only come later
    const small = !chat && (inner.querySelector('button[aria-label="打开侧边栏"]')?.offsetWidth || 0) > 32;
    if (resting && (p === 0 || icons === 1 || chat)) release();
    else {
      touched = inner;
      put(inner, 'transition', 'none');
      if (small) {
        put(inner, 'opacity', String(icons));
        // already at the rail's own width, so its icons are in place instead of sliding in
        for (const k of ['width', 'min-width']) put(inner, k, '56px');
        for (const k of ['clip-path', 'translate']) inner.style.removeProperty(k);
      } else {
        put(inner, 'width', `${card.w}px`);
        put(inner, 'min-width', `${card.w}px`);
        put(inner, 'opacity', String(1 - smooth(0.02, 0.4, p)));
        put(inner, 'clip-path', `inset(${(box.y - card.y).toFixed(1)}px ${(card.x + card.w - box.x - box.w).toFixed(1)}px ${(card.y + card.h - box.y - box.h).toFixed(1)}px ${(box.x - card.x).toFixed(1)}px round ${r.toFixed(1)}px)`);
        if (chat) {
          put(inner, 'transform', 'none');
          const off = parseFloat(inner.style.translate) || 0;
          put(inner, 'translate', `${(off + card.x - inner.getBoundingClientRect().x).toFixed(2)}px`);
        }
      }
    }
    return !resting || (p === 1 && icons < 1);
  }

  let until = 0;
  let going = false;
  const frame = (now) => {
    const busy = place(now);
    going = busy || now < until;
    if (going) requestAnimationFrame(frame);
  };
  const watch = (ms) => {
    until = Math.max(until, performance.now() + ms);
    if (going) return;
    going = true;
    requestAnimationFrame(frame);
  };
  let seen = null;
  const sizes = new ResizeObserver(() => { if (!going) place(performance.now()); watch(200); });
  const look = () => {
    const el = column();
    if (el !== seen) {
      if (seen) sizes.unobserve(seen);
      seen = el;
      if (el) sizes.observe(el);
    }
    if (!going) { if (place(performance.now())) watch(200); }
  };
  addEventListener('click', () => watch(500), true);
  addEventListener('keydown', (e) => { if (e.metaKey) watch(500); }, true);
  addEventListener('resize', () => { place(performance.now()); watch(200); });
  new MutationObserver(() => watch(500)).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-sidebar-collapsed', 'data-ds-collapsed', 'data-ds-pill'] });
  setInterval(look, 500);
  look();

  window.__dsPlate = {
    get p() { return p; },
    get icons() { return icons; },
    // the capsule as the buttons really lie; remembered for the next fold
    capsule(rect) {
      lensOn = true;
      if (['x', 'y', 'w', 'h'].some((k) => Math.abs(rect[k] - pill[k]) > 0.2)) {
        pill = rect;
        try { localStorage.setItem(KEY, JSON.stringify(rect)); } catch { /* private */ }
      }
      watch(300);
    },
    lensGone() { lensOn = false; },
  };
})();

// The folded sidebar (both pages) as an iOS tab bar stood on end: a frosted
// capsule holding the icons, and a liquid lens that follows the pointer. The
// optics are lens.metal (from the Bruno preview) rewritten for WebGL. Clicks go
// to the page's own buttons underneath.
(() => {
  if (window.__dsRailLens) return;
  window.__dsRailLens = true;
  const BLEED = 16;
  const SIDE = 4; // capsule round the 36px buttons
  const style = document.createElement('style');
  style.textContent = `
    #ds-lens-frost, #ds-lens-canvas { position: fixed; pointer-events: none; z-index: 40; display: none; -webkit-app-region: no-drag; }
    #ds-lens-frost { corner-shape: round; border-radius: 999px; background: rgba(255,255,255,.42);
      -webkit-backdrop-filter: blur(24px) saturate(1.8); backdrop-filter: blur(24px) saturate(1.8);
      box-shadow: 0 0 0 .5px rgba(40,36,32,.12), 0 8px 24px rgba(40,36,32,.13); }
    body[data-ds-dark-theme] #ds-lens-frost { background: rgba(60,58,55,.45); box-shadow: 0 0 0 .5px rgba(255,255,255,.12), 0 8px 24px rgba(0,0,0,.4); }
    [data-ds-lensed] svg, [data-ds-lensed] .ds-button__background { opacity: 0 !important; }
    [data-ds-lensed] { background: transparent !important; box-shadow: none !important; }
    /* the capsule is the sidebar now: the full-height card behind it goes */
    html body [data-sidebar-collapsed="true"] > [class*="sidebarCol"] { background: transparent !important; box-shadow: none !important; }
    html body [data-sidebar-collapsed="true"] > [class*="sidebarCol"] div:not(.ds-avatar) { background: transparent !important; }
    [data-ds-rail] > [data-ds-pill] { background: transparent !important; box-shadow: none !important; border: 0 !important; backdrop-filter: none !important; }
    body[data-ds-lens] [data-ds-rail] > div:not([data-ds-pill]) { opacity: 0 !important; }
  `;
  document.head.appendChild(style);
  const sheet = window.__dsPlate; // the frosted sheet itself

  const frost = document.createElement('div');
  frost.id = 'ds-lens-frost';
  const canvas = document.createElement('canvas');
  canvas.id = 'ds-lens-canvas';
  document.body.append(frost, canvas);
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true });
  if (!gl) return;

  const VS = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }';
  // Coordinates are swapped (p.yx) so the bar's long axis is x, as in lens.metal.
  const FS = `precision highp float;
    uniform float dpr, tone, k; uniform vec2 size, c, r, bc, br; uniform vec3 base;
    uniform sampler2D plain, zoomed;
    float capsule(vec2 d, vec2 rr){ return length(vec2(max(abs(d.x) - max(rr.x - rr.y, 0.), 0.), d.y)) - rr.y; }
    vec2 facing(vec2 d, vec2 rr){
      vec2 o = vec2(max(abs(d.x) - max(rr.x - rr.y, 0.), 0.) * sign(d.x), d.y); vec2 e = d / (rr * rr);
      return normalize(mix(normalize(o + 1e-4), normalize(e + 1e-5), .5)); }
    vec2 bent(vec2 p, float bevel, float pull){
      vec2 d = p - c; float t = clamp(1. + capsule(d, r) / bevel, 0., 1.);
      return p + facing(d, r) * pull * (1. - sqrt(max(1. - t * t, 0.))); }
    vec2 splitAt(vec2 p){
      vec2 d = p - c, v = vec2(d.y / r.y, d.x / r.x); float l = length(v);
      return l < 1e-3 ? vec2(0) : v / l * 2.5 * 1.355 * clamp(1. + capsule(d, r) / 8.7, 0., 1.); }
    vec3 weight(float t){ return max(vec3(0), 1. - abs(vec3(t) - vec3(1, 0, -1)) / 1.2); }
    vec4 bar(vec2 p, float inLens){
      vec2 d = p - bc; float sd = capsule(d, br);
      float diag = clamp(.5 - dot(d, normalize(vec2(2, 1))) / (br.y * 2.4), 0., 1.);
      float line = clamp(1. - abs(sd + .5) / .75, 0., 1.) * mix(.10, .28, abs(diag * 2. - 1.));
      float fill = .045 * clamp(.5 - sd * 2., 0., 1.);
      float a = max(fill, line);
      float shade = inLens * smoothstep(-.3, 1.2, sd) * mix(.26, .74, tone);
      return vec4(vec3(tone * a), a + shade * (1. - a)); }
    vec4 tex(sampler2D s, vec2 p){ return texture2D(s, p.yx / size); }
    vec4 over(vec4 top, vec4 under){ return top + under * (1. - top.a); }
    void main(){
      vec2 screen = vec2(gl_FragCoord.x / dpr, size.y - gl_FragCoord.y / dpr);
      vec2 p = screen.yx;
      if (k < .01) { gl_FragColor = tex(plain, p); return; }
      vec2 d = p - c; float sd = capsule(d, r);
      float cut = clamp(.5 - sd * 2., 0., 1.) * smoothstep(0., .3, k);
      vec4 icons = tex(plain, p) * (1. - cut);
      // the glass: the bar seen through the lens, rim light and shade
      vec4 glass;
      float s = exp(-max(sd, 0.) / 5.) * mix(.10, .22, tone) * k;
      vec4 outside = vec4(0, 0, 0, s);
      if (sd > .6) glass = outside;
      else {
        vec2 dir = splitAt(p); vec3 rgb = vec3(0), cover = vec3(0), sum = vec3(0);
        for (int i = -3; i <= 3; i++) {
          float t = float(i) / 3.; vec3 w = weight(t);
          vec4 x = bar(clamp(bent(p + dir * t, 22., 5.6 * k), c - r, c + r), k);
          rgb += x.rgb * w; cover += x.a * w; sum += w; }
        rgb /= sum; cover /= sum;
        float a = max(max(cover.r, cover.g), cover.b);
        vec4 col = vec4(rgb + (a - cover) * base, a);
        vec2 n = facing(d, r);
        float lit = pow(abs(dot(n, normalize(vec2(-.86, -.5)))), 3.);
        float rim = clamp(1. - abs(sd + .7) / .9, 0., 1.) * mix(.14, .62, lit) + exp(sd / 2.2) * .10 * lit;
        float g = (mix(.16, .045, tone) + rim) * k;
        col = col * (1. - g) + vec4(g);
        float edge = clamp(1. - abs(sd) / .6, 0., 1.) * mix(.16, .34, tone) * k;
        col = vec4(col.rgb * (1. - edge), col.a + (1. - col.a) * edge);
        glass = mix(outside, col, clamp(.5 - sd * 2., 0., 1.) * smoothstep(0., .3, k));
      }
      // the icons inside: a magnified copy, folded at the rim, colours split
      vec4 inside = vec4(0);
      if (sd <= .5) {
        vec2 dir = splitAt(p); vec3 rgb = vec3(0), cover = vec3(0), sum = vec3(0);
        for (int i = -3; i <= 3; i++) {
          float t = float(i) / 3.; vec3 w = weight(t);
          vec2 q = bent(p + dir * t, 7., -10.8 * k);
          vec4 x = tex(zoomed, q) * step(capsule(q - c, r), 0.);
          rgb += x.rgb * w; cover += x.a * w; sum += w; }
        rgb /= sum; cover /= sum;
        float a = max(max(cover.r, cover.g), cover.b);
        inside = vec4(rgb + (a - cover) * base, a) * cut;
      }
      gl_FragColor = over(inside, over(icons, glass));
    }`;
  const shader = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn('[rail-lens]', gl.getShaderInfoLog(s));
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VS));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  for (const n of ['dpr', 'tone', 'k', 'size', 'c', 'r', 'bc', 'br', 'base', 'plain', 'zoomed']) U[n] = gl.getUniformLocation(program, n);
  const textures = [0, 1].map((i) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  });
  gl.uniform1i(U.plain, 0);
  gl.uniform1i(U.zoomed, 1);

  // the icon of a button as an image, whichever way the page draws it
  const images = new Map();
  function iconOf(svg) {
    const color = getComputedStyle(svg).color;
    const box = svg.getBoundingClientRect();
    const name = svg.getAttribute('data-ds-icon');
    const use = svg.querySelector('use');
    let src = name && window.dsIcons && window.dsIcons.get(name);
    if (!src && use) {
      const sym = document.querySelector(use.getAttribute('href') || use.getAttribute('xlink:href'));
      if (sym) src = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${sym.getAttribute('viewBox')}" fill="none" stroke-width="${sym.getAttribute('stroke-width') || 1}">${sym.innerHTML}</svg>`;
    }
    if (!src) {
      const copy = svg.cloneNode(true);
      copy.removeAttribute('style');
      copy.removeAttribute('class');
      // the paint comes from the page's style sheet: carry it along
      const from = svg.querySelectorAll('*');
      copy.querySelectorAll('*').forEach((node, i) => {
        const look = from[i] && getComputedStyle(from[i]);
        if (!look) return;
        node.setAttribute('fill', look.fill);
        node.setAttribute('stroke', look.stroke);
        node.removeAttribute('class');
        node.removeAttribute('style');
      });
      copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      src = new XMLSerializer().serializeToString(copy);
    }
    src = src.replace(/ vector-effect="[^"]*"/g, '').replace(/currentColor/g, color)
      .replace(/^<svg([^>]*?) width="[^"]*"/, '<svg$1').replace(/^<svg([^>]*?) height="[^"]*"/, '<svg$1')
      .replace('<svg', `<svg color="${color}" width="${box.width}" height="${box.height}"`);
    let img = images.get(src);
    if (!img) {
      img = new Image();
      img.onload = () => { layoutKey = ''; sign = ''; watch(200); };
      img.src = `data:image/svg+xml,${encodeURIComponent(src)}`;
      images.set(src, img);
    }
    return { img, w: box.width, h: box.height };
  }

  // the buttons of whichever folded rail is on screen
  function railButtons() {
    const pill = document.querySelector('[data-ds-pill]');
    let list = pill
      ? [...pill.querySelectorAll(':scope > [role="button"]')]
      : [...document.querySelectorAll('[data-sidebar-collapsed="true"] [class*="sidebarCol"] button:not([aria-label="账号菜单"]):not([aria-label="批量选择"])')];
    list = list.filter((b) => {
      const box = b.getBoundingClientRect();
      return box.width > 20 && box.left >= 0 && box.left < 100 && getComputedStyle(b).visibility !== 'hidden';
    });
    return list.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
  }

  let bar = null;
  let layoutKey = '';
  function hide() {
    bar = null;
    layoutKey = '';
    frost.style.display = canvas.style.display = 'none';
    if (sheet) sheet.lensGone();
    document.body.removeAttribute('data-ds-lens');
    lift.v = lift.to = lift.speed = 0;
    at = null;
    document.querySelectorAll('[data-ds-lensed]').forEach((b) => b.removeAttribute('data-ds-lensed'));
  }
  function layout(buttons, boxes) {
    const whale = document.querySelector('[data-ds-rail] > div:not([data-ds-pill]) svg');
    const icons = buttons.map((b, i) => {
      const svg = i === 0 && whale ? whale : b.querySelector('svg');
      return svg ? { ...iconOf(svg), cx: boxes[i].left + boxes[i].width / 2, cy: boxes[i].top + boxes[i].height / 2 } : null;
    });
    const dark = document.body.hasAttribute('data-ds-dark-theme');
    const x = Math.min(...boxes.map((b) => b.left)) - SIDE;
    const y = boxes[0].top - SIDE;
    const w = Math.max(...boxes.map((b) => b.width)) + SIDE * 2;
    const h = boxes[boxes.length - 1].bottom - y + SIDE;
    const dpr = window.devicePixelRatio || 2;
    const key = [x, y, w, h, dpr, dark, ...icons.map((i) => i && `${i.img.src.length}${i.img.complete}${i.cy}`)].join();
    buttons.forEach((b) => b.setAttribute('data-ds-lensed', ''));
    if (key === layoutKey) return;
    layoutKey = key;
    bar = { x, y, w, h, dpr, dark, centres: icons.map((i, n) => boxes[n].top + boxes[n].height / 2 - y) };
    if (sheet) sheet.capsule({ x, y, w, h });
    else Object.assign(frost.style, { display: 'block', left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
    if (!document.body.hasAttribute('data-ds-lens')) {
      document.body.setAttribute('data-ds-lens', '');
      if (!sheet) for (const el of [frost, canvas]) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: 'ease-out' });
    }
    const W = w + BLEED * 2;
    const H = h + BLEED * 2;
    Object.assign(canvas.style, { display: 'block', left: `${x - BLEED}px`, top: `${y - BLEED}px`, width: `${W}px`, height: `${H}px` });
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    [1, 1.16].forEach((scale, unit) => {
      const layer = document.createElement('canvas');
      layer.width = canvas.width;
      layer.height = canvas.height;
      const ctx = layer.getContext('2d');
      ctx.scale(dpr, dpr);
      for (const icon of icons) {
        if (!icon || !icon.img.complete) continue;
        const iw = icon.w * scale;
        const ih = icon.h * scale;
        ctx.drawImage(icon.img, icon.cx - x + BLEED - iw / 2, icon.cy - y + BLEED - ih / 2, iw, ih);
      }
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, textures[unit]);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, layer);
    });
    draw();
  }

  // springs as SwiftUI describes them: a duration and a bounce
  const spring = () => ({ v: 0, to: 0, speed: 0, d: 0.3, bounce: 0 });
  const aim = (s, to, d, bounce) => Object.assign(s, { to, d, bounce });
  const pos = spring();
  const lift = spring();
  const stretch = spring();
  const step = (s, dt) => {
    const stiff = (2 * Math.PI / s.d) ** 2;
    const damp = (1 - s.bounce) * 4 * Math.PI / s.d;
    s.speed += (stiff * (s.to - s.v) - damp * s.speed) * dt;
    s.v += s.speed * dt;
  };
  function draw() {
    if (!bar) return;
    const { w, h, dpr, dark } = bar;
    const k = Math.max(0, Math.min(1, lift.v));
    const grow = 0.6 + 0.4 * k;
    const st = stretch.v;
    // swapped axes: first number runs down the bar
    gl.uniform1f(U.dpr, dpr);
    gl.uniform1f(U.tone, dark ? 1 : 0);
    gl.uniform1f(U.k, k);
    gl.uniform2f(U.size, w + BLEED * 2, h + BLEED * 2);
    gl.uniform2f(U.c, pos.v + BLEED, w / 2 + BLEED);
    gl.uniform2f(U.r, 31 * (1 + st) * grow, 28 * (1 - st * 0.5) * grow);
    gl.uniform2f(U.bc, h / 2 + BLEED, w / 2 + BLEED);
    gl.uniform2f(U.br, h / 2, w / 2);
    gl.uniform3fv(U.base, dark ? [0.24, 0.24, 0.26] : [0.86, 0.85, 0.87]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  let running = false;
  let last = 0;
  function run(now) {
    const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
    last = now;
    for (const s of [pos, lift, stretch]) for (let i = 0; i < 4; i++) step(s, dt / 4);
    if (stretch.to && stretch.v >= stretch.to * 0.7) aim(stretch, 0, 0.42, 0.5);
    draw();
    running = [pos, lift, stretch].some((s) => Math.abs(s.to - s.v) > 0.001 || Math.abs(s.speed) > 0.01);
    if (running) requestAnimationFrame(run);
  }
  const wake = () => {
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(run);
  };

  let at = null;
  let used = null;
  const leave = () => {
    used = null;
    if (at === null && lift.to === 0) return;
    at = null;
    aim(lift, 0, 0.26, 0);
    wake();
  };
  function hover(x, y) {
    if (!bar || x < bar.x - 6 || x > bar.x + bar.w + 6 || y < bar.y || y > bar.y + bar.h) return leave();
    const py = y - bar.y;
    let i = 0;
    bar.centres.forEach((c, n) => { if (Math.abs(py - c) < Math.abs(py - bar.centres[i])) i = n; });
    if (used === i) return;
    used = null;
    const to = bar.centres[i] + (py - bar.centres[i]) * 0.3; // drawn to the icon, leaning with the pointer
    if (at === null) {
      if (lift.v < 0.05) { pos.v = to; pos.speed = 0; }
      aim(lift, 1, 0.34, 0.42);
      aim(pos, to, 0.34, 0.42);
    } else if (at !== i) {
      aim(pos, to, 0.36, 0.28);
      aim(stretch, 0.24, 0.1, 0);
    } else aim(pos, to, 0.22, 0.1);
    at = i;
    wake();
  }
  addEventListener('pointermove', (e) => hover(e.clientX, e.clientY), true);
  document.documentElement.addEventListener('pointerleave', leave);
  // a click only chooses: the lens goes away until the pointer moves to another icon
  addEventListener('pointerdown', () => { if (at !== null) { const was = at; leave(); used = was; } }, true);
  // The capsule is only drawn round buttons that have come to rest: the page
  // slides and resizes them while it folds, and drawing round that is what made
  // it balloon and hop. Any movement takes it away at once.
  let rest = '';
  let calm = 0;
  let sign = '';
  function track() {
    const buttons = railButtons();
    const boxes = buttons.map((b) => b.getBoundingClientRect());
    const ready = buttons.length > 1
      && boxes.every((b) => b.width >= 30 && b.width <= 40 && b.left > 14 && b.left < 30 && Math.abs(b.left - boxes[0].left) < 1)
      && !document.querySelector('[aria-modal="true"], .ds-modal-content');
    const now = ready ? boxes.map((b) => `${b.left.toFixed(1)},${b.top.toFixed(1)}`).join() : '';
    // the swapped-in buttons pause for a frame or two before they slide home
    calm = now && now === rest ? calm + 1 : 0;
    const still = calm > 1 || (calm > 0 && !!bar);
    rest = now;
    if (!still) {
      // on its way out the drawn icons fade with the sheet, buttons or not
      if (bar && sheet && sheet.icons > 0.01 && sheet.p < 1) leave();
      else if (bar) hide();
      sign = '';
      return;
    }
    const first = buttons[buttons.length - 1].querySelector('svg');
    const next = [now, devicePixelRatio, document.body.hasAttribute('data-ds-dark-theme'), first && getComputedStyle(first).color,
      ...buttons.map((b) => b.querySelector('svg')?.getAttribute('data-ds-icon') || b.querySelector('svg')?.getAttribute('data-ds-own'))].join();
    if (next === sign && buttons.every((b) => b.hasAttribute('data-ds-lensed'))) return;
    sign = next;
    layout(buttons, boxes);
  }
  // frame by frame for a moment after anything that may fold the sidebar,
  // otherwise a slow look
  let until = 0;
  let watching = false;
  const frame = () => {
    track();
    watching = performance.now() < until;
    if (watching) requestAnimationFrame(frame);
  };
  function watch(ms) {
    until = Math.max(until, performance.now() + ms);
    if (watching) return;
    watching = true;
    requestAnimationFrame(frame);
  }
  new MutationObserver(() => {
    if (bar && !sheet && !document.querySelector('[data-ds-pill], [data-sidebar-collapsed="true"]')) hide();
    watch(900);
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-sidebar-collapsed', 'data-ds-collapsed', 'data-ds-pill', 'data-ds-dark-theme'] });
  addEventListener('click', (e) => {
    // the first button opens the sidebar: out of its way before it slides in
    const first = bar && railButtons()[0];
    if (first && first.contains(e.target)) { if (!sheet) hide(); calm = -20; sign = ''; }
    watch(900);
  }, true);
  addEventListener('keydown', (e) => { if (e.metaKey || e.key === 'Escape') watch(900); }, true);
  addEventListener('resize', () => watch(300));
  setInterval(() => { if (!watching) { track(); if (rest && !bar) watch(300); } }, 1000);
  watch(1500);
})();

// Menus grow out of the button (or the point) that was pressed.
(() => {
  if (window.__dsMenuGrow) return;
  window.__dsMenuGrow = true;
  const MENU = '[data-menu-popup],[role="menu"]:not([data-menu-popup] *),.ds-dropdown-menu,#ds-plus-menu,#ds-add-menu,[class*="bRhRbq_panel"]';
  let at = null;
  addEventListener('pointerdown', (e) => { at = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
  const seen = new WeakSet();
  const grow = (menu, tries = 0) => {
    if (!tries && seen.has(menu)) return;
    seen.add(menu);
    // a frame callback still runs before the menu is first painted, and by
    // then it has been placed; measuring is over, so the scale misleads nobody
    requestAnimationFrame(() => {
      if (!menu.isConnected || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const r = menu.getBoundingClientRect();
      // the chat site puts its menu in place a few frames after adding it
      if (!r.width) { if (tries < 12) grow(menu, tries + 1); return; }
      const near = at && performance.now() - at.t < 1500 ? at : { x: r.left + 20, y: r.top };
      const x = Math.max(0, Math.min(r.width, near.x - r.left));
      const y = Math.max(0, Math.min(r.height, near.y - r.top));
      menu.style.transformOrigin = `${x}px ${y}px`;
      menu.animate([{ opacity: 0, scale: '.92' }, { opacity: 1, scale: '1' }], { duration: 150, easing: 'cubic-bezier(.2,.9,.3,1)' });
    });
  };
  new MutationObserver((list) => {
    for (const m of list) for (const n of m.addedNodes) {
      if (n.nodeType !== 1) continue;
      if (n.matches(MENU)) grow(n);
      else if (n.firstElementChild) n.querySelectorAll(MENU).forEach((el) => grow(el));
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
