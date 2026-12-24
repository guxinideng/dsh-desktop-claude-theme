// The composer pet: the whale traced from the user's own reference glyph.
// Purely local and decorative; it reads the page and never calls a model.
// Click: it squishes and winks (keep poking and it sulks). Double click: it
// performs. Rub the mouse to and fro over it: petting. Drag: lifted by the tail.
// Press and hold: the cup game. While the agent works it acts that out. Right click: switch between blue and black.
// With pet-crab.js and its artwork (personal build) a crab stands here instead;
// where it goes and what the agent is doing are still worked out below.
(() => {
  if (window.__dsPet) return;
  window.__dsPet = true;
  const CRAB = window.__dsCrab;
  const BODY = 'data:image/png;base64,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';
  const TAIL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMAAAADACAYAAABS3GwHAAAEuklEQVR42u3dv4scZRgH8O/mzgiiSa4xaKGEFNoZUAKCrYpBRBAUyyAq+AcIQgJilyBYBQULC8W0QTCKNoKdjWJhoxDFRhLIL4wmudsbi32HG4fby93u7GbYfD7wspfNMDO3vM/7Pu+P2UsAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAmI2Bj4AtLDV+Hvo4uJMbR40ld4xd5fWtJF8kOdp6Hxa68g+SPJqkKuVKkgfL+4NFjHRo1okqyavl9VqSPUkeL/9WZ1j41OfeJBeSrCe5WV6PldZ/2cdEFnjWZ1eSz0prv1ZKleS7cowAYKGnPJ9vVP56DDAsr8+WY3b7uFjE9Gd3kh9KhW8GwHp573KSJ8vxdxkPkAWb819J8nej0letIKhKEBwZs1h2uwJ3WWpGFwGwL8nFMQHQTIWqJB8leeQ2zyYuWayj6wC4tEUANNOhKsm/SV5vDaDnuVaRJIeSvJHkZUHAPAKgLquNYz5pnGt5xvfZPP+p1ljlnZ6kZdwBAVAfU1fAL5McnGFK1KzUB8v16vu4Ue7j9yT3LOKKNf0MgKo1ZXolyfFGTzDY4T20S3uAu5Lk/TIQb/ZC643rr0iFmCYALk8QAO11gxPbTIfqlGY7KcuRJL+NuV59r5fK7yAAmCgA9ma0BWKSAKhniVbLzy/dIh9vp0l7SuXdV1rxlSSHk7yS5PMxY492AJwvv4MAYKIce5Dk7CYt7E7KeiMITm4SBINWSvN2yefPlxa8WcbNPo3rfb4t5zcIZuJB5pkpA6A9OH4zGyvHzYr5VCul2Sq1WtvmjNQH9isxbQB81UEAVI3tFFeT3N+4zt4kH5aZmyqj3aZrjcHsemtgu5PxxwsCgEnVleZ4K42ZptQV83SSA0lebLX6ww6uMSz3e7GkVKZAmSoAXmukFVUHZX2Tyr464SB7qyA7pvVn2pmgQZL9Sc7dYtA5SStdv3Z1zuZ5f25sxdD6M/U44JmOxgGb9QRdlrqXOqr1p+tU6OOOU6GuSz1QvprkAXP/dL0ecHgGKUuXpe6dvrEBjlmMB+5O8mvHY4EuW/+6Z3pOADCrNOhkT9Og+n5OqfzMqgfYldG8+rme9QJ16vP1hLtOYaIZoRs9CIJ6dflakofjy92YUyr03phtyPPO++trH5f6MM9UaHeSd5P81eEWhml3mJrzZ+72Z7SvZ549wTCjDXPbecYAZp4OJfNZJFtr9TQntPz0YWC8nOS+JD/NqCdob4X+JRvPFCyZ8aEvs0OHMtqGMJxin089sF0t5Wbj/04neTqjB2nM9tC7XaPJxt7+4RTz+e1yIf//6sWZ5vzyKSZRTbn1eFgq9eUk32e0nfmPcs6zSf4sdbP5LDCkT39C6UBGC1I7fXyx7i0+TfLQNr/zE9K32aBjpeJfbzy4fqtSf4Pbmdb5mkWuT+9b/8emXAx7IhvfFNGbuV3YTu5fJfkno0Wp1R202FUJnutJfizvrfpIIf35a+Cwkz1CmWIWCAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKBj/wH6XuH4I34QuQAAAABJRU5ErkJggg==';
  const COLOR_KEY = 'ds-pet-color';
  const style = document.createElement('style');
  style.textContent = `
    #ds-pet { position: fixed; transition: left .25s ease; width: 44px; height: 44px; z-index: 5; cursor: pointer; --pet: rgb(108,139,214); --hole: var(--dsw-alias-bg-base, #faf9f5); }
    #ds-pet[data-color="black"] { --pet: rgb(41,37,33); }
    body[data-ds-dark-theme] #ds-pet[data-color="black"] { --pet: rgb(214,210,200); }
    #ds-pet svg { width: 100%; height: 100%; overflow: visible; animation: ds-pet-bob 3.2s ease-in-out infinite; }
    #ds-pet .ink { fill: var(--pet); }
    #ds-pet .tail { transform-origin: 495px 250px; }
    #ds-pet[data-state="run"] .tail { animation: ds-pet-tail .9s ease-in-out infinite; }
    #ds-pet .spout, #ds-pet .bang, #ds-pet .heart, #ds-pet .lid, #ds-pet .happy { display: none; }
    #ds-pet[data-state="run"] .spout { display: inline; animation: ds-pet-spout 1.1s ease-out infinite; }
    #ds-pet[data-state="ask"] .bang { display: inline; }
    #ds-pet[data-blink] .wide, #ds-pet[data-happy] .wide, #ds-pet[data-act="sleep"] .wide { display: none; }
    #ds-pet .pupil { transition: transform .14s ease-out; }
    #ds-pet[data-canvas] svg { visibility: hidden; animation: none !important; }
    #ds-pet[data-covered] svg { animation: none !important; }
    #ds-pet-stage { position: fixed; z-index: 5; pointer-events: none; }
    .ds-pet-cup { position: fixed; z-index: 6; cursor: pointer; }
    #ds-pet[data-state="ask"] svg { animation: ds-pet-peek .8s ease-in-out infinite; }
    #ds-pet[data-blink] .lid { display: inline; }
    #ds-pet[data-happy] .heart, #ds-pet[data-happy] .happy { display: inline; }
    #ds-pet[data-happy] svg { animation: ds-pet-jump .5s ease-out 2; }
    @keyframes ds-pet-bob { 50% { transform: translateY(2px); } }
    @keyframes ds-pet-tail { 50% { transform: rotate(-9deg); } }
    @keyframes ds-pet-spout { from { transform: translateY(20px); opacity: 1; } to { transform: translateY(-30px); opacity: 0; } }
    @keyframes ds-pet-peek { 50% { transform: translateY(-5px); } }
    @keyframes ds-pet-jump { 40% { transform: translateY(-10px); } }
    #ds-pet .zzz { display: none; }
    #ds-pet[data-act] svg { transform-origin: 50% 55%; }
    #ds-pet[data-act="roll"] svg { animation: ds-pet-roll 1.1s ease-in-out; }
    #ds-pet[data-act="swim"] svg { animation: ds-pet-swim 2.4s ease-in-out; }
    #ds-pet[data-act="stretch"] svg { animation: ds-pet-stretch 1.2s ease-in-out; }
    #ds-pet[data-act="wiggle"] svg { animation: ds-pet-wiggle .9s ease-in-out; }
    #ds-pet[data-act="dive"] svg { animation: ds-pet-dive 1.8s ease-in-out; }
    #ds-pet[data-act="spray"] .spout { display: inline; animation: ds-pet-spout .8s ease-out 2; }
    #ds-pet[data-act="sleep"] .lid, #ds-pet[data-act="sleep"] .zzz { display: inline; }
    #ds-pet[data-act="sleep"] .zzz { animation: ds-pet-spout 2.2s ease-out infinite; }
    #ds-pet[data-act="sleep"] svg { animation: ds-pet-bob 5s ease-in-out infinite; }
    @keyframes ds-pet-roll { to { transform: rotate(360deg); } }
    @keyframes ds-pet-swim { 30% { transform: translateX(-26px) rotate(-6deg); } 55% { transform: translateX(-26px) scaleX(-1); } 80% { transform: translateX(0) scaleX(-1); } }
    @keyframes ds-pet-stretch { 35% { transform: scale(1.18, .84); } 65% { transform: scale(.9, 1.14); } }
    @keyframes ds-pet-wiggle { 20% { transform: rotate(12deg); } 40% { transform: rotate(-12deg); } 60% { transform: rotate(8deg); } 80% { transform: rotate(-6deg); } }
    @keyframes ds-pet-dive { 40% { transform: translateY(26px) rotate(-28deg); opacity: 0; } 60% { transform: translateY(26px) rotate(28deg); opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { #ds-pet * , #ds-pet svg { animation: none !important; } }
  `;
  document.head.appendChild(style);
  const pet = document.createElement('div');
  pet.id = 'ds-pet';
  pet.setAttribute('aria-hidden', 'true');
  pet.innerHTML = `<svg viewBox="0 0 640 640">
    <defs>
      <mask id="ds-pet-body" style="mask-type:alpha"><image href="${BODY}" width="640" height="640"/></mask>
      <mask id="ds-pet-tail" style="mask-type:alpha"><image href="${TAIL}" width="640" height="640"/></mask>
    </defs>
    <rect class="ink" width="640" height="640" mask="url(#ds-pet-body)"/>
    <g class="tail"><rect class="ink" width="640" height="640" mask="url(#ds-pet-tail)"/></g>
    <g class="lid"><ellipse class="ink" cx="404" cy="292" rx="46" ry="46"/><path d="M376 290q28 26 56 0" fill="none" stroke="var(--hole)" stroke-width="12" stroke-linecap="round"/></g>
    <g class="happy"><ellipse class="ink" cx="404" cy="292" rx="46" ry="46"/><path d="M374 302q30 -34 60 0" fill="none" stroke="var(--hole)" stroke-width="13" stroke-linecap="round"/></g>
    <g class="wide"><ellipse class="ink" cx="404" cy="292" rx="46" ry="46"/><circle cx="404" cy="291" r="43" fill="var(--hole)"/><circle class="ink pupil" cx="404" cy="291" r="21"/></g>
    <g class="spout" fill="rgb(150,185,240)"><circle cx="262" cy="70" r="13"/><circle cx="345" cy="78" r="13"/><circle cx="303" cy="92" r="10"/></g>
    <g class="bang"><rect x="60" y="40" width="90" height="130" rx="30" fill="rgb(204,120,92)"/><rect x="96" y="62" width="18" height="60" rx="9" fill="#fff"/><circle cx="105" cy="143" r="10" fill="#fff"/></g>
    <g class="zzz" fill="var(--pet)" font-weight="700"><text x="300" y="100" font-size="110">z</text><text x="390" y="50" font-size="80">z</text></g>
    <path class="heart" fill="rgb(232,104,100)" d="M115 170L73 116a25 25 0 0 1 42 -28a25 25 0 0 1 42 28z"/>
  </svg>`;
  pet.dataset.color = localStorage.getItem(COLOR_KEY) === 'black' ? 'black' : 'blue';
  pet.hidden = true;
  document.body.appendChild(pet);


  const { sin, cos, abs, PI, min, max, hypot, floor, random } = Math;
  const TAU = PI * 2;
  const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const seg = (u, a, b) => clamp((u - a) / (b - a));
  const ease = (x) => x * x * (3 - 2 * x);
  const hop = (k) => 4 * k * (1 - k);
  const rnd = (n) => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - floor(v); };
  let actTimer = 0;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const shown = (el) => !!el && el.getClientRects().length > 0;

  // ---- Stage ----
  // Anything bigger than a CSS wiggle is drawn on a canvas that exists only
  // while it plays. Units are px; (0,0) is the ground right under the whale,
  // whose body is about 33 x 24. The canvas never takes a click.
  const STAGE = { left: 100, right: 60, up: 92, down: 12 };
  const PX = 44 / 640;
  const FOOT = CRAB?.FOOT || { x: 300 * PX, y: 468 * PX }; // inside the 44px box
  const BLUE = 'rgb(108,139,214)', WATER = 'rgb(140,177,238)', CLAY = 'rgb(204,120,92)', RED = 'rgb(232,104,100)';
  const SUN = 'rgb(236,186,88)', LEAF = 'rgb(118,164,114)', WOOD = 'rgb(196,150,118)';
  const art = {};
  for (const [k, src] of [['body', BODY], ['tail', TAIL]]) { art[k] = new Image(); art[k].src = src; }
  const tints = new Map();
  function tinted(part, color) {
    const key = part + color;
    if (!tints.has(key)) {
      if (tints.size > 12) tints.clear();
      const k = document.createElement('canvas'); k.width = k.height = 192;
      const c = k.getContext('2d');
      c.drawImage(art[part], 0, 0, 192, 192);
      c.globalCompositeOperation = 'source-in'; c.fillStyle = color; c.fillRect(0, 0, 192, 192);
      tints.set(key, k);
    }
    return tints.get(key);
  }

  let g = null;      // the stage's 2d context while something plays
  let look = { x: 0, y: 0 };
  let C = {};        // theme colours, read when something starts
  let blend = 1;     // 0 = resting pose and no props, 1 = fully in the act
  function readColors() {
    const s = getComputedStyle(pet);
    const probe = document.createElement('i');
    probe.style.cssText = 'display:none;color:var(--hole)';
    pet.appendChild(probe);
    const hole = getComputedStyle(probe).color;
    probe.remove();
    const dark = document.body.hasAttribute('data-ds-dark-theme');
    C = {
      ink: s.getPropertyValue('--pet').trim(), hole, pale: dark && pet.dataset.color === 'black',
      line: dark ? 'rgb(196,188,174)' : 'rgb(92,84,76)',
      sand: dark ? 'rgb(140,131,116)' : 'rgb(202,192,170)',
      snow: dark ? 'rgb(222,230,244)' : 'rgb(172,193,230)',
      cloud: dark ? 'rgb(122,126,138)' : 'rgb(190,196,208)',
      paper: dark ? 'rgb(236,231,220)' : '#fffefb',
    };
  }

  const circ = (x, y, r, f, ry) => { g.beginPath(); g.ellipse(x, y, max(r, 0), max(ry ?? r, 0), 0, 0, TAU); g.fillStyle = f; g.fill(); };
  const ring = (x, y, r, col, w, ry, a = 0, b = TAU) => { g.beginPath(); g.ellipse(x, y, max(r, 0), max(ry ?? r, 0), 0, a, b); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); };
  const line = (p, col, w) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
  const poly = (p, f) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fillStyle = f; g.fill(); };
  const box = (x, y, w, h, r, f) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = f; g.fill(); };
  const at = (x, y, rot, fn) => { g.save(); g.translate(x, y); g.rotate(rot); fn(); g.restore(); };
  const fade = (a, fn) => { if (a <= 0) return; g.save(); g.globalAlpha *= min(a, 1); fn(); g.restore(); };
  const heart = (x, y, s, col = RED) => at(x, y, 0, () => { g.scale(s, s); g.beginPath(); g.moveTo(0, 9); g.bezierCurveTo(-16, -3, -8, -14, 0, -6); g.bezierCurveTo(8, -14, 16, -3, 0, 9); g.fillStyle = col; g.fill(); });
  const star = (x, y, r, col = SUN, rot = 0) => { const p = []; for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .48 : r, a = rot - PI / 2 + i * PI / 5; p.push(x + cos(a) * q, y + sin(a) * q); } poly(p, col); };
  const drop = (x, y, r) => { g.beginPath(); g.moveTo(x, y - r * 1.9); g.quadraticCurveTo(x + r * 1.4, y, x, y + r); g.quadraticCurveTo(x - r * 1.4, y, x, y - r * 1.9); g.fillStyle = WATER; g.fill(); };
  const cloud = (x, y, s) => { circ(x - 7 * s, y, 5 * s, C.cloud); circ(x, y - 3 * s, 7 * s, C.cloud); circ(x + 7 * s, y, 5 * s, C.cloud); box(x - 12 * s, y - 1 * s, 24 * s, 6 * s, 3 * s, C.cloud); };
  const bubble = (x, y, r) => { circ(x, y, r, 'rgba(140,177,238,.24)'); ring(x, y, r, WATER, 1.2); ring(x, y, r * .62, C.paper, 1.3, undefined, 3.5, 4.5); };

  function drawEye(kind, lx, ly) { // in the glyph's own 640 units
    const X = 404, Y = 292;
    const pen = (d, w = 15) => { g.strokeStyle = C.hole; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(d)); };
    circ(X, Y, 46, C.ink);
    if (kind === 'shut') pen('M374 288q30 30 60 0');
    else if (kind === 'happy') pen('M372 304q32 -38 64 0');
    else if (kind === 'squint') pen('M382 266l38 26l-38 26');
    else if (kind === 'star') star(X, Y, 46, C.pale ? C.hole : 'rgb(250,216,130)');
    else if (kind === 'heart') { g.save(); heart(X, Y + 4, 3.6, 'rgb(250,190,185)'); g.restore(); }
    else {
      circ(X, Y - 1, 43, C.hole);
      circ(X + clamp(lx, -1, 1) * 20, Y - 1 + clamp(ly, -1, 1) * 20, 21, C.ink);
      if (kind === 'angry') { g.save(); g.beginPath(); g.arc(X, Y, 46, 0, TAU); g.clip(); poly([352, 254, 456, 290, 456, 200, 352, 200], C.ink); g.restore(); }
    }
  }
  // x,y is where its belly touches the ground; it eases in from and back to rest
  function whale(o = {}) {
    const k = blend, v = (n, d) => lerp(d, o[n] ?? d, k), s = PX * v('scale', 1);
    g.save();
    if (k > 0) g.globalAlpha /= k; // props fade with the act, the whale does not
    g.translate(v('x', 0), v('y', 0) - 168 * s); g.rotate(v('rot', 0));
    g.scale((o.flip && k > .5 ? -1 : 1) * s, s);
    g.translate(0, 168); g.scale(v('sx', 1), v('sy', 1)); g.translate(-300, -468);
    if (k > .5) o.under?.();
    g.drawImage(tinted('body', C.ink), 0, 0, 640, 640);
    g.save(); g.translate(495, 250); g.rotate(v('tail', 0)); g.translate(-495, -250); g.drawImage(tinted('tail', C.ink), 0, 0, 640, 640); g.restore();
    if (o.blush) fade(o.blush * k, () => circ(388, 372, 30, 'rgb(240,150,155)', 19));
    drawEye(k > .5 ? o.eye : '', o.lx ?? look.x, o.ly ?? look.y);
    g.globalAlpha *= k; o.on?.();
    g.restore();
  }

  // ---- What it plays by itself: draw(u 0..1, t seconds) ----
  // room = px needed [left, right, up] so it never covers text or a button
  const ACTS = {
    ball: { room: [18, 24, 58], dur: 1, loops: 5, draw(u, t) {
      const h = hop(u), hit = max(0, 1 - min(u, 1 - u) * 8), x = sin(t * 1.3) * 3;
      whale({ x: x + 1, sx: 1 + hit * .12, sy: 1 - hit * .16, tail: sin(t * 8) * .18, lx: -.3, ly: -1 + hit * .5 });
      at(x, -30 - h * 20 + hit * 3, t * 3, () => { circ(0, 0, 7, C.paper); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 7, i * TAU / 3, i * TAU / 3 + TAU / 6); g.fillStyle = [CLAY, SUN, WATER][i]; g.fill(); } ring(0, 0, 7, C.sand, .8); });
    } },
    gum: { room: [48, 30, 36], dur: 4.4, draw(u, t) {
      const b = ease(seg(u, .08, .64)), pop = seg(u, .66, .78), r = 2 + b * 15, back = pop > 0 ? sin(pop * PI) : 0;
      whale({ x: 4 + back * 5, rot: back * .2, sx: 1 + (u < .66 ? sin(t * 9) * .03 : 0), eye: u < .66 ? 'shut' : u < .84 ? '' : 'happy', lx: -1, ly: 0 });
      if (u < .66) bubble(-7 - r, -12 - b * 5, r); else fade(1 - pop, () => { for (let i = 0; i < 9; i++) { const a = i * TAU / 9, q = 15 + pop * 6; line([-24 + cos(a) * q, -17 + sin(a) * q, -24 + cos(a) * (q + 5), -17 + sin(a) * (q + 5)], WATER, 1.8); } });
    } },
    swing: { room: [42, 46, 66], dur: 2.8, loops: 2, draw(u) {
      const a = sin(u * TAU) * .42, x = -sin(a) * 54, y = -62 + cos(a) * 54;
      line([-22, -62, 22, -62], C.sand, 3); line([-17, -62, x - 17, y], C.sand, 1.3); line([17, -62, x + 17, y], C.sand, 1.3);
      whale({ x, y: y - 1, rot: a * .3, tail: -cos(u * TAU) * .4, eye: 'happy' }); box(x - 20, y - 1, 40, 3.6, 1.8, CLAY);
    } },
    kite: { room: [76, 24, 74], dur: 5, draw(u, t) {
      const x = -52 + sin(u * TAU) * 9, y = -52 + sin(u * TAU * 2) * 6, r = cos(u * TAU) * .35;
      whale({ rot: -.06 + sin(t * 2) * .04, lx: -1, ly: -.9, tail: sin(t * 3) * .14 });
      g.beginPath(); g.moveTo(-12, -13); g.quadraticCurveTo(-28, -16, x, y); g.strokeStyle = C.line; g.lineWidth = .9; g.stroke();
      at(x, y, r, () => { poly([0, -13, 10, 0, 0, 14, -10, 0], CLAY); poly([0, -13, 10, 0, 0, 0], SUN); poly([0, 14, -10, 0, 0, 0], SUN); g.beginPath(); g.moveTo(0, 14); for (let i = 1; i < 9; i++) g.lineTo(sin(i * 1.1 + t * 6) * 2.4, 14 + i * 1.7); g.strokeStyle = CLAY; g.lineWidth = 1.4; g.stroke(); });
    } },
    surf: { room: [54, 46, 42], dur: 4.4, draw(u) {
      const p = u * TAU * 2, wy = (x) => -7 + sin(x * .085 + p) * 4.2 , x = sin(u * TAU) * 8, y = wy(x), sl = cos(x * .085 + p) * .33;
      const e = (v) => ease(clamp((50 - abs(v + 2)) / 18)); // the wave thins out at both ends
      whale({ x: x + sin(sl) * 5, y: y - 3.4, rot: sl, tail: -sl * .9, eye: u > .5 ? 'happy' : '', lx: -1, ly: .2 });
      at(x, y - 1.2, sl, () => {
        // a longboard: upturned nose on the left, cream stripes, fin under the tail
        poly([13, 1, 20, 1, 21, 6, 17, 5], C.line);
        g.beginPath(); g.moveTo(-29, -7); g.quadraticCurveTo(-22, 3, 0, 3); g.quadraticCurveTo(19, 3, 27, -2.4); g.quadraticCurveTo(12, -3, 0, -3); g.quadraticCurveTo(-17, -3, -29, -7); g.fillStyle = CLAY; g.fill();
        g.save(); g.clip(); poly([-20, -8, -15, -8, -11, 5, -16, 5], 'rgb(253,236,196)'); poly([-13, -8, -11, -8, -7, 5, -9, 5], 'rgb(253,236,196)'); line([-6, .2, 27, .2], SUN, 1.3); g.restore();
      });
      g.beginPath(); g.moveTo(-52, 5); for (let v = -52; v <= 48; v += 3) g.lineTo(v, lerp(5, wy(v) + 1.6, e(v))); g.lineTo(48, 5); g.closePath(); g.fillStyle = WATER; g.fill();
    } },
    music: { room: [30, 32, 52], dur: 1.1, loops: 5, draw(u, t) {
      const b = abs(sin(u * TAU));
      whale({ rot: sin(u * TAU) * .11, sy: 1 - b * .08, sx: 1 + b * .05, eye: 'happy', tail: sin(u * TAU * 2) * .22, on() {
        g.beginPath(); g.moveTo(262, 262); g.bezierCurveTo(190, 60, 400, 40, 392, 170); g.strokeStyle = CLAY; g.lineWidth = 34; g.lineCap = 'round'; g.stroke();
        circ(262, 268, 66, CLAY, 80); circ(262, 268, 36, C.paper, 46);
      } });
      for (let i = 0; i < 3; i++) { const k = (t * .42 + i / 3) % 1; fade(sin(k * PI) * 1.5, () => at((i % 2 ? 22 : -22) + sin(k * 6 + i) * 3, -20 - k * 26, .15, () => { const col = [CLAY, WATER, SUN][i]; circ(-1.6, 3.4, 2.7, col, 2); line([.6, 3.4, .6, -5, 4.6, -3.4], col, 1.5); })); }
    } },
    butterfly: { room: [34, 34, 52], dur: 6, draw(u, t) {
      const l = ease(seg(u, .4, .54)) * (1 - ease(seg(u, .82, .96))), x = lerp(cos(u * TAU * 2) * 24, -2, l), y = lerp(-36 + sin(u * TAU * 3) * 8, -28.5, l), f = l > .98 ? .55 + sin(t * 3) * .4 : .15 + abs(sin(t * 15)) * .85;
      whale({ lx: (x - 7) / 14, ly: (y + 12) / 14, tail: l > .9 ? 0 : sin(t * 6) * .15, blush: l });
      at(x, y, .1, () => { for (const s of [-1, 1]) { circ(s * 4.2 * f, -2, 4.4 * f + .4, CLAY, 4.4); circ(s * 3.2 * f, 2.6, 3 * f + .4, SUN, 3); } line([0, -4, 0, 4], C.line, 1.4); });
    } },
    snow: { room: [32, 32, 52], dur: 6, draw(u, t) {
      const pile = seg(u, .05, .68), sh = u > .7 && u < .84, off = seg(u, .72, .92);
      for (let i = 0; i < 13; i++) { const k = (t * .2 + rnd(i)) % 1; fade(min(k, 1 - k) * 8, () => circ(-30 + rnd(i + 40) * 60 + sin(t + i) * 2, -52 + k * 52, 1.2 + rnd(i + 9) * .8, C.snow)); }
      whale({ rot: sh ? sin(t * 42) * .15 : 0, eye: sh ? 'squint' : u > .84 ? 'happy' : u > .4 ? '' : 'shut', lx: -.4, ly: -1, on() { if (off > 0) return; g.beginPath(); g.moveTo(150, 195); g.bezierCurveTo(170, 150 - pile * 170, 370, 110 - pile * 170, 395, 175); g.bezierCurveTo(320, 140, 230, 150, 150, 195); g.fillStyle = C.snow; g.fill(); } });
      if (off > 0 && off < 1) for (let i = 0; i < 11; i++) { const a = PI + i / 10 * PI; circ(cos(a) * (9 + off * 22), -24 + sin(a) * off * 18 + off * off * 26, 2.8 - off * 1.4, C.snow); }
    } },
    umbrella: { room: [34, 32, 66], dur: 5.5, draw(u, t) {
      const o = ease(seg(u, .26, .36)) * (1 - ease(seg(u, .92, 1)));
      cloud(-12, -58, .9); cloud(12, -60, 1);
      for (let i = 0; i < 12; i++) { const x = -29 + i * 5, k = (t * 1.3 + rnd(i)) % 1, top = o > .8 && abs(x + 1) < 26 ? -46 + (abs(x + 1) / 26) ** 2 * 10 : -1, y = -53 + k * 54; if (y < top - 4) line([x, y, x - .6, y + 4], WATER, 1.5); }
      whale({ eye: o > .7 ? 'happy' : 'squint', rot: o < .2 ? sin(t * 22) * .04 : 0 });
      if (o > 0) { line([-1, -23, -1, -44], C.line, 1.6); g.beginPath(); g.moveTo(-1 - 26 * o, -34); g.quadraticCurveTo(-1 - 23 * o, -49, -1, -50); g.quadraticCurveTo(-1 + 23 * o, -49, -1 + 26 * o, -34); for (let i = 0; i < 3; i++) g.quadraticCurveTo(-1 + (17.3 - i * 17.3) * o, -39, -1 + (8.7 - i * 17.3) * o, -34); g.fillStyle = CLAY; g.fill(); }
    } },
    firework: { room: [38, 40, 74], dur: 4.8, draw(u, t) {
      const n = min(2, floor(u * 3)), k = u * 3 - n, cols = [CLAY, SUN, WATER], x = [-20, 20, 0][n], y = [-50, -52, -56][n], r = seg(k, 0, .32), b = seg(k, .32, 1);
      whale({ sy: k < .1 ? .85 : 1, eye: k > .4 ? 'star' : '', lx: x / 20, ly: -1, tail: sin(t * 7) * .15 });
      if (r < 1) { const px = lerp(-1, x, r), py = lerp(-26, y, ease(r)); circ(px, py, 2.2, cols[n]); for (let i = 1; i < 4; i++) fade(1 - i / 4, () => circ(px - x * .04 * i, py + i * 3, 1.5, SUN)); }
      else fade(1.5 - b * 1.5, () => { for (let i = 0; i < 10; i++) { const a = i * TAU / 10, q = 1 - (1 - b) ** 3; line([x + cos(a) * q * 8, y + sin(a) * q * 8 + b * b * 4, x + cos(a) * q * 16, y + sin(a) * q * 16 + b * b * 6], i % 2 ? cols[n] : cols[(n + 1) % 3], 2); } });
    } },
    trampoline: { room: [30, 32, 70], dur: 2.8, loops: 2, draw(u) {
      const n = floor(u * 2) % 2, k = u * 2 % 1, air = seg(k, .14, 1), h = hop(air) * (n ? 34 : 24), dip = k < .14 ? sin(k / .14 * PI) * 5 : 0;
      whale({ y: -9 - h + dip, rot: n ? -air * TAU : 0, sx: 1 + dip * .04, sy: 1 - dip * .05, eye: n && air > .2 && air < .9 ? 'squint' : 'happy', tail: sin(air * TAU) * .3 });
      g.beginPath(); g.moveTo(-26, -8); g.quadraticCurveTo(0, -8 + dip * 2, 26, -8); g.strokeStyle = CLAY; g.lineWidth = 2.8; g.lineCap = 'round'; g.stroke(); line([-26, -8, -28, 1], C.line, 2); line([26, -8, 28, 1], C.line, 2);
    } },
    box: { room: [30, 32, 38], dur: 5.5, draw(u, t) {
      const inn = ease(seg(u, .06, .14)) * (1 - ease(seg(u, .9, .97))), p = min(1, max(sin(seg(u, .2, .46) * PI), sin(seg(u, .56, .82) * PI)) * 1.8), left = u < .5, open = max(1 - inn, p);
      const card = 'rgb(214,184,144)', edge = 'rgb(188,156,116)', y = lerp(0, 12 - p * 21, inn), rise = (1 - inn) * 14;
      for (const s of [-1, 1]) poly([s * 20, -17 + rise, s * (21 + open * 8), -18 - open * 6 + rise, s * (21 + open * 8), -15.4 - open * 6 + rise, s * 20, -14 + rise], edge);
      g.save(); g.beginPath(); g.rect(-60, -92, 130, 92 + lerp(2, -14, inn)); g.clip(); whale({ x: -1, y, flip: !left && inn > .9, lx: sin(t * 3.4), ly: 0, eye: p > .95 && !left ? 'happy' : '' }); g.restore();
      fade(inn * 3, () => { box(-20, -17 + rise, 40, 17.5 - rise, 1.5, card); box(-3, -17 + rise, 6, 17.5 - rise, 0, 'rgb(232,210,176)'); if (inn > .98 && p < .04) for (const x of [-12, -7]) circ(x, -9, 1.5, 'rgb(62,56,50)'); });
    } },
    flower: { room: [48, 24, 44], dur: 6, draw(u, t) {
      const gr = ease(seg(u, .22, .6)), b = ease(seg(u, .56, .7)), w = u > .1 && u < .52, x = -36, y = -12 - gr * 17;
      whale({ eye: b > .9 ? 'happy' : w ? 'shut' : '', lx: -1, ly: 0, sy: w ? 1 + sin(t * 12) * .03 : 1, blush: b });
      if (w) for (let i = 0; i < 8; i++) { const k = (t * 1.2 + i / 8) % 1; drop(lerp(-2, x, k), lerp(-25, -14, k) - hop(k) * 16, 1.6); }
      if (gr > 0) { g.beginPath(); g.moveTo(x, -11); g.quadraticCurveTo(x - 3 * gr, -18, x, y); g.strokeStyle = LEAF; g.lineWidth = 2; g.lineCap = 'round'; g.stroke(); at(x, -15, -.5, () => circ(-4.6 * gr, 0, 4.6 * gr, LEAF, 2.2 * gr)); at(x, -17, .5, () => circ(4.6 * gr, 0, 4.6 * gr, LEAF, 2.2 * gr)); }
      if (b > 0) at(x, y - 1, sin(t * 2) * .12, () => { for (let i = 0; i < 6; i++) { const a = i * TAU / 6; circ(cos(a) * 4.8 * b, sin(a) * 4.8 * b, 3.7 * b, CLAY); } circ(0, 0, 3.2 * b, SUN); });
      poly([x - 8, -10, x + 8, -10, x + 6, 0, x - 6, 0], WOOD); box(x - 9.5, -12.5, 19, 4, 1.4, 'rgb(180,130,98)');
    } },
    blocks: { room: [60, 26, 50], dur: 6, draw(u, t) {
      const f = ease(seg(u, .68, .8)), cols = [CLAY, SUN, LEAF, WATER], wob = u > .5 && !f ? sin(t * 14) * .5 * seg(u, .5, .68) : 0;
      for (let i = 0; i < 4; i++) { const k = seg(u, .05 + i * .11, .14 + i * .11); if (!k) continue; const x0 = -35 + (i % 2 ? 1.5 : -1.5), y0 = -4.5 - i * 9.4; at(x0 + (f ? lerp(0, -18 + i * 12 - (i % 2 ? 3 : 0), f) : wob * i), f ? lerp(y0, -4.5, f * f) : lerp(-46, y0, k * k), f * i * PI / 2, () => box(-5.5, -4.5, 11, 9, 1.6, cols[i])); }
      whale({ x: f ? 2 : 0, rot: f > 0 && f < 1 ? .16 : 0, sy: u > .86 ? .94 : 1, eye: !f && u > .5 ? 'star' : u > .84 ? 'shut' : '', lx: -1, ly: -.6 + f, tail: u < .5 ? (u * 9 % 1 < .4 ? -.3 : .05) : u > .84 ? .4 : 0 });
    } },
    hoop: { room: [32, 32, 34], dur: 1.1, loops: 4, draw(u) {
      const a = u * TAU, h = (s, e) => at(cos(a) * 3, -11 + cos(a) * 1.4, sin(a) * .16, () => { ring(0, 0, 25, CLAY, 3, 7, s, e); g.setLineDash([4, 6]); ring(0, 0, 25, SUN, 3, 7, s, e); g.setLineDash([]); });
      h(PI, TAU); whale({ x: -cos(a) * 2.6, rot: -sin(a) * .09, eye: 'happy', tail: sin(a) * .25 }); h(0, PI);
    } },
    sneeze: { room: [54, 38, 34], dur: 4, draw(u, t) {
      const w = seg(u, .08, .48), go = seg(u, .5, .62), b = seg(u, .74, .92), sl = (1 - (1 - go) ** 3) * 14 * (1 - ease(b));
      whale({ x: sl, rot: u < .5 ? max(0, sin(w * PI * 3) * .5 + w) * .24 : (1 - go) * -.5, sx: 1 + (u < .5 ? w * .1 : 0), sy: u < .5 ? 1 + w * .1 : 1 - (1 - go) * .16, eye: u < .08 ? '' : u < .7 ? 'squint' : 'happy', tail: go > 0 && go < 1 ? -.5 : 0 });
      if (u > .5 && u < .82) for (let i = 0; i < 26; i++) { const k = seg(u, .5, .62 + rnd(i) * .18) ** .6, a = PI + (rnd(i + 5) - .5) * 1.15, q = 6 + k * (14 + rnd(i + 60) * 24); fade((1 - k) * 2.2, () => circ(-9 + cos(a) * q, -12 + sin(a) * q + k * k * 5, 1 + rnd(i + 90) * 1.5, WATER)); }
    } },
    plane: { room: [38, 46, 60], dur: 4.6, draw(u) {
      const k = ease(seg(u, .12, .84)), hit = seg(u, .84, .92), a = k * TAU, end = u > .84, px = end ? -15 - hit * 3 : 6 + sin(a) * 32 - k * 21, py = end ? -14 + hit * hit * 11 : -30 - (1 - cos(a)) * 11 + k * 16, ang = Math.atan2(-sin(a) * 11 * TAU + 16, cos(a) * 32 * TAU - 21);
      whale({ lx: (px - 7) / 14, ly: (py + 12) / 14, eye: end && u < .95 ? 'squint' : '', rot: hit > 0 && hit < 1 ? sin(hit * PI) * .2 : 0, tail: u < .16 ? sin(seg(u, 0, .16) * PI) * -.6 : 0 });
      at(px, py, end ? .5 : ang, () => { poly([9, 0, -7, -6, -3.6, 0], C.paper); poly([9, 0, -7, 6, -3.6, 0], C.sand); line([9, 0, -7, -6, -3.6, 0, -7, 6, 9, 0, -3.6, 0], C.line, .9); });
    } },
    // the bubbles pop when the mouse touches them, and popping keeps it going
    bubbles: { room: [36, 36, 66], dur: 9, draw(u, t, dt, s) {
      s.all ??= []; s.next = (s.next ?? .2) - dt; s.joy = max(0, (s.joy || 0) - dt); s.puff = max(0, (s.puff || 0) - dt * 4);
      if (s.next < 0 && u < .8) { s.next = .55; s.puff = 1; s.all.push({ x: -1, y: -26, r: 0, R: 4.5 + random() * 4, vx: (random() - .5) * 13, vy: -9 - random() * 5, p: random() * 6 }); }
      whale({ sx: 1 - s.puff * .07, sy: 1 + s.puff * .09, eye: s.joy ? 'happy' : '', tail: s.joy ? sin(t * 18) * .3 : sin(t * 3) * .1 });
      for (const b of s.all) {
        if (b.pop) { b.pop += dt * 3.4; fade(1 - b.pop, () => { for (let i = 0; i < 6; i++) { const a = i * TAU / 6, q = b.r + b.pop * 6; circ(b.x + cos(a) * q, b.y + sin(a) * q, 1.2, WATER); } }); continue; }
        b.r += (b.R - b.r) * min(1, dt * 4); b.x += (b.vx + sin(t * 2 + b.p) * 4) * dt; b.y += b.vy * dt;
        if (hypot(mouse.x - run.ox - b.x, mouse.y - run.oy - b.y) < b.r + 4 && b.r > 2) { b.pop = .01; s.joy = .9; run.t = max(0, run.t - .5); }
        if (b.y < -58 || abs(b.x) > 30) b.pop = .01;
        bubble(b.x, b.y, b.r);
      }
      s.all = s.all.filter((b) => !(b.pop >= 1));
    } },
  };

  // ---- Running one thing at a time ----
  let run = null; // { name, t, s, ox, oy, frame }
  const mouse = { x: -999, y: -999 };
  const home = () => { const r = pet.getBoundingClientRect(); return { x: parseFloat(pet.style.left) + FOOT.x || r.x, y: parseFloat(pet.style.top) + FOOT.y || r.y }; };

  // True when the px box around the whale has no text, picture or control in it.
  const SOLID = 'button,a,img,video,input,textarea,pre,table,[role="button"],[contenteditable="true"],.ds-composer-card';
  function hitsContent(x, y) {
    for (const el of document.elementsFromPoint(x, y)) {
      if (el === pet || pet.contains(el)) continue;
      const solid = el.closest(SOLID);
      if (solid) return true;
      for (const n of el.childNodes) {
        if (n.nodeType !== 3 || !n.data.trim()) continue;
        const r = document.createRange(); r.selectNodeContents(n);
        for (const q of r.getClientRects()) if (x > q.left - 3 && x < q.right + 3 && y > q.top - 2 && y < q.bottom + 2) return true;
      }
    }
    return false;
  }
  function roomMap() { // sampled once, then each act looks up its own box
    const o = home(), hits = [];
    for (let y = -74; y <= -2; y += 8) for (let x = -76; x <= 46; x += 8) {
      if (x > -14 && x < 22 && y > -26) continue; // where it always sits
      const px = o.x + x, py = o.y + y;
      if (px < 4 || py < 4 || px > innerWidth - 4 || hitsContent(px, py)) hits.push([x, y]);
    }
    return hits;
  }
  const fits = ([l, r, up], hits) => !hits.some(([x, y]) => x >= -l - 4 && x <= r + 4 && y >= -up - 4);

  function start(name, frame, room, extra) {
    finish();
    clearTimeout(actTimer); delete pet.dataset.act; delete pet.dataset.happy;
    readColors();
    const cv = document.createElement('canvas'), dpr = devicePixelRatio || 1;
    cv.id = 'ds-pet-stage';
    const w = STAGE.left + STAGE.right, h = STAGE.up + STAGE.down;
    cv.width = Math.ceil(w * dpr); cv.height = Math.ceil(h * dpr); cv.style.width = `${w}px`; cv.style.height = `${h}px`;
    document.body.appendChild(cv);
    const o = home();
    run = { name, frame, room, cv, c: cv.getContext('2d'), dpr, t: 0, k: 1, s: {}, ox: o.x, oy: o.y, last: performance.now(), check: 0, ...extra };
    pet.dataset.canvas = '1';
    draw(0);
    run.raf = requestAnimationFrame(tick);
  }
  function finish() {
    if (!run) return;
    cancelAnimationFrame(run.raf); run.cv.remove(); run.cups?.forEach((d) => d.remove());
    run = null; g = null; delete pet.dataset.canvas; aim();
    planNext();
  }
  const leave = () => { if (run && !run.out) run.out = .001; }; // fade the props away, then stop
  function draw(dt) {
    const r = run;
    g = r.c; g.setTransform(r.dpr, 0, 0, r.dpr, 0, 0); g.clearRect(0, 0, 999, 999); g.globalAlpha = 1;
    if (!r.free) { const o = home(); r.ox = o.x; r.oy = o.y; }
    r.cv.style.left = `${r.ox - STAGE.left}px`; r.cv.style.top = `${r.oy - STAGE.up}px`;
    g.translate(STAGE.left, STAGE.up);
    blend = 1; r.frame(dt);
  }
  function tick(now) {
    const r = run; if (!r) return;
    // the pennant can stand for hours: it only sways, 20 frames a second do
    if (r.kind === 'done' && r.phase === 'loop' && now - r.last < 48) { r.raf = requestAnimationFrame(tick); return; }
    const dt = min(r.kind === 'done' ? .06 : .034, (now - r.last) / 1000); r.last = now; r.t += dt;
    if (r.out) { r.out += dt * 5; if (r.out >= 1) { finish(); return; } }
    if (r.room && (r.check += dt) > .5) { r.check = 0; if (!fits(r.room, roomMap())) leave(); }
    aim(); draw(dt);
    if (run === r) r.raf = requestAnimationFrame(tick);
  }
  function perform(name) {
    const a = ACTS[name], total = a.dur * (a.loops || 1);
    start(name, (dt) => {
      const t = run.t; if (t >= total) { queueMicrotask(finish); }
      blend = ease(clamp(min(t / .28, (total - t) / .28))) * (run.out ? 1 - min(1, run.out) : 1);
      g.globalAlpha = blend;
      if (blend < .001) { g.globalAlpha = 1; blend = 0; whale(); return; }
      a.draw(min(t, total - .0001) / a.dur % 1, t, dt, run.s);
    }, a.room);
  }

  window.__dsPet = { shuffle: () => shuffle(), now: () => run ? `${run.name}:${run.kind || ''}:${run.phase || ''}` : '', play: perform, acts: Object.keys(ACTS), fitting: () => { const h = roomMap(); return Object.keys(ACTS).filter((n) => fits(ACTS[n].room, h)); } };

  // ---- Eyes: they follow the mouse whenever it is just sitting there ----
  const pupil = pet.querySelector('.pupil');
  let aimed = '';
  function aim() {
    if (mouse.x < -900) return;
    const o = home(), dx = mouse.x - o.x - 7, dy = mouse.y - o.y + 12, d = hypot(dx, dy) || 1, k = min(1, d / 34);
    look = { x: dx / d * k, y: dy / d * k };
    const v = `translate(${Math.round(look.x * 20)}px,${Math.round(look.y * 20)}px)`;
    if (!run && v !== aimed) { aimed = v; pupil.style.transform = v; }
  }
  let aiming = 0;

  // ---- Playing with it ----
  const spring = (s, k, to, dt, stiff = 260, damp = 11) => { const v = k + 'V'; s[k] ??= to; s[v] ??= 0; s[v] += ((to - s[k]) * stiff - s[v] * damp) * dt; return (s[k] += s[v] * dt); };
  const bits = (s, dt, fn) => { s.bits = (s.bits || []).filter((b) => (b.life -= dt * 1.2) > 0); for (const b of s.bits) { b.x += b.vx * dt; b.y += b.vy * dt; fade(b.life * 2, () => fn(b)); } };

  function poke(x) {
    if (run?.name !== 'poke') start('poke', (dt) => {
      const s = run.s, t = run.t;
      s.mood = max(0, (s.mood || 0) - dt * .7); s.wink = max(0, (s.wink || 0) - dt);
      const mad = s.mood > 3.2; s.big = lerp(s.big || 0, mad ? 1 : 0, min(1, dt * 9));
      const q = spring(s, 'q', 0, dt), px = spring(s, 'x', 0, dt, 170, 10);
      whale({ x: px + (mad ? sin(t * 50) * .7 : 0), scale: 1 + s.big * .22, sx: 1 - q * .5, sy: 1 + q * .5, rot: px * .025, eye: mad ? 'angry' : s.wink > .95 ? 'squint' : s.wink ? 'happy' : '' });
      if (mad) for (const d of [-1, 1]) for (let i = 0; i < 2; i++) { const k = (t * 1.6 + i / 2) % 1; fade(1 - k, () => circ(d * (8 + k * 13), -29 - k * 8, 2 + k * 2.6, C.sand)); }
      else if (s.wink) heart(-15, -27 - (1.2 - s.wink) * 5, .45);
      if (t > .3 && !s.wink && !mad && abs(q) + abs(px) < .02 && abs(s.qV) < .05) queueMicrotask(finish);
    });
    const s = run.s, d = x < home().x + 2 ? 1 : -1;
    s.qV = (s.qV || 0) + 7; s.xV = (s.xV || 0) + d * 70; s.mood = min(5, (s.mood || 0) + 1.1); s.wink = 1.2;
  }

  function stroke() {
    start('stroke', (dt) => {
      const s = run.s, t = run.t;
      s.since = (s.since || 0) + dt; s.joy = clamp((s.joy ?? .4) + (s.since < .25 ? 1.6 : -1.1) * dt); s.n = (s.n ?? .2) + dt;
      if (s.joy > .3 && s.since < .4 && s.n > .34) { s.n = 0; (s.bits ??= []).push({ x: -12 + random() * 24, y: -27, vx: (random() - .5) * 9, vy: -13, life: 1, r: .36 + random() * .22 }); }
      const l = spring(s, 'l', s.since < .3 ? clamp((mouse.x - run.ox) / 20, -1, 1) * .14 : 0, dt, 90, 12), q = spring(s, 'q', s.since < .3 ? .14 : 0, dt);
      whale({ rot: l, sy: 1 - q, sx: 1 + q * .7, eye: s.joy > .1 ? 'happy' : '', blush: s.joy, tail: s.joy > .3 ? sin(t * 12) * .28 : 0 });
      bits(s, dt, (b) => heart(b.x, b.y, b.r));
      if (s.since > 1.1 && !s.bits.length) queueMicrotask(finish);
    });
  }

  function lift() { // by the tail; let go and it drops back to its place
    const TX = (590 - 300) * PX, TY = (140 - 300) * PX, DY = 168 * PX;
    start('lift', (dt) => {
      const s = run.s, held = press?.drag;
      if (held) {
        s.x = lerp(s.x ?? run.ox + TX, mouse.x, min(1, dt * 24)); s.y = lerp(s.y ?? run.oy - DY + TY, mouse.y, min(1, dt * 24));
        const vx = dt ? (s.x - (s.px ?? s.x)) / dt : 0; s.px = s.x;
        s.r ??= 0; s.w ??= 0;
        if (calm.matches) s.r = -1.06; else { s.w += (-(s.r + 1.06) * 60 - s.w * 3.2 + clamp(vx, -900, 900) * .07) * dt; s.r += s.w * dt; }
        const cx = s.x - (TX * cos(s.r) - TY * sin(s.r)), cy = s.y - (TX * sin(s.r) + TY * cos(s.r));
        run.ox = cx; run.oy = cy + DY; s.v = 0;
      } else {
        const o = home(); if (calm.matches) { queueMicrotask(finish); }
        s.v += 1500 * dt; run.oy += s.v * dt; run.ox = lerp(run.ox, o.x, min(1, dt * 9)); s.r = lerp(s.r, 0, min(1, dt * 9));
        if (run.oy >= o.y) { if (s.v > 120) s.qV = 5; run.oy = o.y; s.v *= -.35; if (abs(s.v) < 60) s.v = 0; }
        s.rest = s.v === 0 && abs(run.ox - o.x) < 1 ? (s.rest || 0) + dt : 0;
        if (s.rest > .5) queueMicrotask(finish);
      }
      const q = held ? 0 : spring(s, 'q', 0, dt, 260, 10);
      whale({ rot: s.r, sx: 1 + q * .4, sy: 1 - q * .4, tail: held ? .16 + sin(run.t * 9) * .06 : 0, eye: held && abs(s.w) > 3 ? 'squint' : '', lx: held ? 0 : undefined, ly: held ? 1 : undefined });
    });
    run.free = true;
  }

  const CUP_ROOM = [42, 42, 48];
  // The answer comes from the system's random numbers, each cup as likely as
  // the next; only a third time running in the same cup is drawn again.
  const dice = (n) => { const v = new Uint32Array(1), top = 2 ** 32 - 2 ** 32 % n; do crypto.getRandomValues(v); while (v[0] >= top); return v[0] % n; };
  let lastCups = [];
  function shuffle() {
    let goal; do goal = dice(3); while (lastCups.length === 2 && lastCups.every((c) => c === goal));
    lastCups = [...lastCups, goal].slice(-2);
    for (;;) { // any two cups may change places; keep the first shuffle that ends on that cup
      const swaps = []; let at = 1, last = -1;
      for (let i = 5 + dice(4); i > 0; i--) { let p; do p = dice(3); while (p === last); last = p; const [a, b] = [[0, 1], [1, 2], [0, 2]][p]; swaps.push([a, b]); at = at === a ? b : at === b ? a : at; }
      if (at === goal) return swaps;
    }
  }
  function cups() {
    start('cups', (dt) => {
      const s = run.s, t = run.t, X = [-28, 0, 28];
      blend = 1 - min(.99, run.out || 0); g.globalAlpha = blend;
      if (!s.pos) { s.pos = [0, 1, 2]; s.swaps = shuffle(); s.done = 0; }
      const cx = s.pos.map((k) => X[k]), up = [0, 0, 0], jump = [0, 0, 0], step = .42, st = t - 1.25;
      const inn = ease(seg(t, .1, .5)), cover = ease(seg(t, .85, 1.15)); // it shrinks, then the cups come down
      const settle = (n) => { while (s.done < n) { const [a, b] = s.swaps[s.done++]; s.pos = s.pos.map((k) => (k === a ? b : k === b ? a : k)); } };
      const n = floor(st / step);
      if (st > 0 && n < s.swaps.length) { // one hops right over, the other slides back behind
        settle(n); const [a, b] = s.swaps[n], k = ease(st / step % 1);
        s.pos.forEach((q, i) => { cx[i] = X[q]; if (q === a) { cx[i] = lerp(X[a], X[b], k); jump[i] = hop(k) * 25; } if (q === b) { cx[i] = lerp(X[b], X[a], k); jump[i] = -.001; } });
      } else if (st > 0) {
        settle(s.swaps.length); s.pos.forEach((q, i) => { cx[i] = X[q]; });
        if (!run.cups && s.pick == null) run.cups = X.map((x) => { const d = document.createElement('div'); d.className = 'ds-pet-cup'; d.style.cssText = `left:${run.ox + x - 12}px;top:${run.oy - 24}px;width:24px;height:25px`; d.addEventListener('mousedown', (e) => e.preventDefault()); d.addEventListener('click', () => { s.pick = s.pos.findIndex((q) => X[q] === x); s.at = run.t; run.cups.forEach((e) => e.remove()); run.cups = null; }); document.body.appendChild(d); return d; });
        if (s.pick == null && t > 12) { s.pick = 1; s.at = t; s.gaveUp = true; run.cups?.forEach((e) => e.remove()); run.cups = null; }
      }
      let bye = 0, win = false;
      if (s.pick != null) { const k = t - s.at; up[s.pick] = ease(clamp(k * 5)); if (k > .6) up[1] = max(up[1], ease(clamp((k - .6) * 5))); win = s.pick === 1 && !s.gaveUp && k > .15; bye = ease(seg(k, 1.7, 2.1)); if (k > 2.15) queueMicrotask(finish); }
      const small = lerp(1, .58, inn * (1 - bye)), wx = s.pick != null ? lerp(cx[1], 0, bye) : cx[1];
      if (cover < .98 || up[1] > .02) whale({ x: wx, scale: small, y: win && !bye ? -abs(sin(t * 9)) * 4 : 0, eye: win ? 'happy' : '', tail: win ? sin(t * 14) * .3 : 0 });
      if (win) fade(1 - bye, () => { for (let i = 0; i < 5; i++) { const a = PI + (i + .5) * PI / 5; star(cx[1] + cos(a) * 17, -8 + sin(a) * 15, 2.8, i % 2 ? SUN : CLAY, t * 3); } });
      fade(seg(t, .5, .8) * (1 - bye), () => [0, 1, 2].sort((a, b) => jump[a] - jump[b]).forEach((i) => at(cx[i], -jump[i] - up[i] * 23 - (1 - cover) * 24, up[i] * .22, () => { poly([-10.5, 0, 10.5, 0, 7.6, -20, -7.6, -20], CLAY); poly([-9.6, -6.5, 9.6, -6.5, 9, -10.5, -9, -10.5], 'rgb(238,184,160)'); box(-11.6, -2.8, 23.2, 3, 1.4, 'rgb(180,98,72)'); })));
    }, CUP_ROOM);
  }

  // ---- While the agent works (drawings in pet-states.js) ----
  const S = window.__dsPetStates;
  let statesReady = false;
  S?.ready.then(() => { statesReady = true; });
  let flag = false;       // a pennant stands until you touch the whale
  let planted = false;    // it has been seen going up already
  let dizzyUntil = 0;     // after an error
  let tool = null, before = null;
  const STEP = '[class*="O_Ebla_label"]';
  const lastStep = () => [...document.querySelectorAll(STEP)].findLast((e) => e.textContent.trim()); // rows inside a step carry an empty one
  let past = '';
  function working() {
    // the last line that says what is going on: 正在读取文件, 准备运行命令,
    // 已读取文件并执行了命令，正在思考下一步 …
    const text = lastStep()?.textContent.split(' · ')[0] || '', now = Date.now();
    let kind = /^(正在|准备)(读取|搜索|访问)/.test(text) ? 'files' : /^(正在|准备)(写入|编辑|运行)/.test(text) ? 'code' : '';
    if (/思考下一步/.test(text)) { // a step can come and go between two looks: see what the line has gained
      const got = (re) => re.test(text) && !re.test(past);
      if (past && got(/修改|写入|执行|运行/)) kind = 'code'; else if (past && got(/读取|搜索|访问/)) kind = 'files';
      past = text;
    }
    if (kind) tool = { kind, at: now };
    // most steps are over in a blink: let each be seen before it goes back to thinking
    return tool && now - tool.at < 2600 ? tool.kind : 'think';
  }
  const stops = () => [...document.querySelectorAll('[class*="l_V-RG_label"]')].filter((e) => /停止/.test(e.textContent)).length;
  const failures = () => document.querySelectorAll('.ds-err').length;
  function follow() { // called four times a second, after pet.dataset.state is set
    const now = Date.now(), state = pet.dataset.state;
    const session = document.querySelector('[data-sidebar-right-session]')?.getAttribute('data-sidebar-right-session') || '';
    if (state !== 'idle') {
      if (!before || before.session !== session) { before = { session, failures: failures(), stops: stops() }; past = '准备'; }
      flag = planted = false; dizzyUntil = 0;
    } else if (before) {
      const was = before; before = tool = null;
      if (was.session === session) setTimeout(() => ended(was, session), 350); // the error card comes a moment later
    }
    const doing = () => state === 'ask' ? 'ask' : state === 'run' ? working() : now < dizzyUntil ? 'crash' : flag ? 'done' : '';
    if (crab) { crab.show(doing(), { quietSince, lastKey }); return; }
    if (!statesReady || calm.matches || press || (run && run.name !== 'state')) return;
    const want = doing();
    if (run) {
      if (run.kind === want || run.phase === 'out' || (run.phase === 'in' && run.kind !== 'done')) return;
      if (want !== 'ask' && state === 'run' && run.t < 1.6 && run.kind !== 'done') return;
      go('out', run.kind === 'done' ? 4 : 1.3);
    } else if (want && fits(S.acts[want].room, roomMap())) show(want);
  }
  function ended(was, session) {
    if (pet.dataset.state !== 'idle' || was.session !== (document.querySelector('[data-sidebar-right-session]')?.getAttribute('data-sidebar-right-session') || '')) return;
    if (failures() > was.failures) { dizzyUntil = Date.now() + 11000; return; }
    if (stops() > was.stops) return; // you stopped it: nothing to celebrate
    flag = true; planted = false;
  }
  function go(phase, speed = 1) { run.phase = phase; run.p = 0; run.speed = speed; }
  // start() has read the page's colours by the time the first frame is drawn
  const colours = () => { readColors(); return { ...S.theme(document.body.hasAttribute('data-ds-dark-theme'), pet.dataset.color === 'black'), bg: C.hole }; };
  function show(kind) {
    const a = S.acts[kind];
    start('state', (dt) => {
      const r = run;
      if (r.phase === 'loop') { r.u += dt / a.loop; if (r.u >= 1) r.u -= 1; }
      else {
        if (r.phase === 'out') r.u = (r.u + dt / a.loop) % 1;
        r.p += dt * r.speed / a[r.phase];
        if (r.p >= 1) {
          if (r.phase === 'in') { if (kind === 'done') planted = true; go('loop'); r.u = 0; if (r.stow) go('out'); }
          else { r.p = 1; if (r.stow) flag = planted = false; queueMicrotask(finish); }
        }
      }
      S.paint(g, r.theme, a, { phase: r.phase, p: r.p, u: r.u, t: r.t, mem: r.s, look: [look.x, look.y] });
    }, a.room, { kind, phase: kind === 'done' && planted ? 'loop' : 'in', p: 0, u: 0, speed: 1, theme: colours() });
  }
  // Touching it takes the pennant down; while it goes up, it comes down right after.
  function stow() {
    if (run?.name !== 'state' || run.kind !== 'done') return false;
    if (run.phase === 'loop') go('out');
    run.stow = true;
    return true;
  }

  // Telling the gestures apart: a press that stays put is a poke, one that
  // moves lifts it, one that lingers brings the cups; no press at all, just
  // rubbing to and fro over it, is petting.
  let press = null, clicks = 0, clickTimer = 0;
  const idle = () => pet.dataset.state === 'idle';
  const crab = CRAB?.attach(pet, {
    fits: (name) => fits(CRAB.room(name), roomMap()),
    touched: () => { const was = flag; flag = planted = false; return was; },
  });
  if (crab) window.__dsPet = crab;
  if (!crab) {
  pet.addEventListener('mousedown', (e) => e.preventDefault()); // keep the caret in the composer
  pet.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || run?.name === 'cups') return;
    mouse.x = e.clientX; mouse.y = e.clientY;
    if (stow()) return;
    if (run && run.name !== 'poke') finish();
    clearTimeout(clickTimer);
    pet.setPointerCapture(e.pointerId);
    press = { x: e.clientX, y: e.clientY };
    press.hold = setTimeout(() => { if (!press || press.drag || !idle() || calm.matches || !fits(CUP_ROOM, roomMap())) return; press = null; clicks = 0; cups(); }, 550);
  });
  let rub = { x: 0, y: 0, dir: 0, far: 0, turns: [] };
  // coming back in from the same side is a second pass, not a rub
  pet.addEventListener('pointerenter', (e) => { rub.x = e.clientX; });
  pet.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    if (press) { if (!press.drag && hypot(e.clientX - press.x, e.clientY - press.y) > 6) { press.drag = true; clearTimeout(press.hold); lift(); } return; }
    if (e.buttons) return;
    if (run?.name === 'stroke') { run.s.since = 0; return; }
    const now = performance.now(), dx = e.clientX - rub.x; rub.x = e.clientX;
    if (abs(dx) > 60) { rub.far = 0; rub.turns = []; return; }
    if (dx * rub.dir < 0) { if (abs(rub.far) > 7) rub.turns.push(now); rub.far = 0; }
    if (dx) { rub.dir = Math.sign(dx); rub.far += dx; }
    rub.turns = rub.turns.filter((v) => now - v < 1300);
    if (rub.turns.length >= 2 && run?.name !== 'cups' && run?.name !== 'lift') { rub.turns = []; if (!stow() && (run?.name !== 'poke' || run.s.mood < 2)) stroke(); }
  });
  const release = (e) => {
    if (!press) return;
    const p = press; press = null; clearTimeout(p.hold);
    if (p.drag || e.type === 'pointercancel') return;
    poke(e.clientX); clicks += 1; clearTimeout(clickTimer);
    clickTimer = setTimeout(() => { const n = clicks; clicks = 0; if (n === 2 && idle()) { finish(); play(true); } }, 380);
  };
  // Listened for on the window: the pet can lose the pointer while it is held
  // (the page moves or hides it, the button is let go over the title bar or
  // another view), and must never stay stuck to the mouse.
  window.addEventListener('pointerup', release, true);
  window.addEventListener('pointercancel', release, true);
  const lost = () => release({ type: 'pointercancel' });
  window.addEventListener('blur', lost);
  for (const type of ['pointermove', 'pointerover', 'pointerdown']) window.addEventListener(type, (e) => { if (press && !(e.buttons & 1)) lost(); }, true);
  pet.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    pet.dataset.color = pet.dataset.color === 'blue' ? 'black' : 'blue';
    localStorage.setItem(COLOR_KEY, pet.dataset.color);
    if (run) { readColors(); if (run.name === 'state') run.theme = colours(); }
  });
  }

  // ---- On its own ----
  // Once in a while, never while you type or a reply is coming in, and not
  // one of the last few again. After a long quiet spell it dozes until the
  // mouse moves or a task starts.
  const MOVES = { roll: 1100, swim: 2400, stretch: 1200, wiggle: 900, dive: 1800, spray: 1700 };
  const SLEEP_AFTER_MS = 3 * 60 * 1000;
  const TYPING_MS = 12 * 1000;
  let recent = [];
  let quietSince = Date.now(), lastKey = 0, nextAt = 0;
  function planNext() { nextAt = Date.now() + 45000 + random() * 40000; }
  planNext();
  function act(name) {
    clearTimeout(actTimer);
    delete pet.dataset.act;
    void pet.offsetWidth; // restart the animation
    pet.dataset.act = name;
    if (MOVES[name]) actTimer = setTimeout(() => delete pet.dataset.act, MOVES[name]);
  }
  function play(asked) {
    planNext();
    if (calm.matches) return;
    const hits = roomMap(), fresh = (n) => !recent.includes(n);
    const big = Object.keys(ACTS).filter((n) => fresh(n) && fits(ACTS[n].room, hits)), small = Object.keys(MOVES).filter(fresh);
    const from = big.length && (asked || !small.length || random() < .7) ? big : small, name = from[floor(random() * from.length)];
    recent.push(name); recent = recent.slice(-8); // 5 of the 6 small moves can be in here at most
    if (recent.filter((n) => MOVES[n]).length > 4) recent.splice(recent.findIndex((n) => MOVES[n]), 1);
    if (ACTS[name]) perform(name); else act(name);
  }
  const wake = () => {
    quietSince = Date.now();
    if (pet.dataset.act === 'sleep') act('stretch');
  };
  document.addEventListener('mousemove', (e) => {
    wake(); mouse.x = e.clientX; mouse.y = e.clientY;
    if (!crab && !aiming && !run && !pet.hidden) aiming = requestAnimationFrame(() => { aiming = 0; aim(); });
  }, { passive: true, capture: true });
  document.addEventListener('keydown', () => { wake(); lastKey = Date.now(); if (run && ACTS[run.name]) leave(); }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) rest(); });
  setInterval(() => {
    if (crab || pet.hidden || document.hidden || covered || !idle() || pet.dataset.act || run || press) return;
    const now = Date.now();
    if (now - quietSince > SLEEP_AFTER_MS) act('sleep');
    else if (now >= nextAt && now - lastKey > TYPING_MS) play();
  }, 5000);

  function askCard() {
    let el = [...document.querySelectorAll('[data-ds-confirm-btn]')].find(shown);
    while (el && !(el.offsetWidth > 260 && parseFloat(getComputedStyle(el).borderTopLeftRadius) >= 12)) el = el.parentElement;
    return el;
  }
  let covered = false;
  const rest = () => { crab?.stop(); if (run) { press = null; finish(); } };
  const place = () => {
    if (document.hidden) return;
    // the chat page lies over this one: hold still until it is gone
    covered = !!document.querySelector('#ds-mode-switch [data-mode="chat"][aria-pressed="true"]');
    pet.toggleAttribute('data-covered', covered);
    if (covered) { rest(); return; }
    // while it waits for your yes the card with the question takes the composer's place
    const card = [...document.querySelectorAll('.ds-composer-card')].find(shown) || askCard();
    // behind a dialog the pet would float over it
    if (!card || document.querySelector('[role="dialog"][aria-modal="true"]')) { pet.hidden = true; rest(); return; }
    const r = card.getBoundingClientRect();
    // the crab stands on the edge itself, where the middle of the whale was
    const x = Math.round(r.right - (crab ? 63 : 66));
    const y = Math.round(r.top) - (crab ? CRAB.FOOT.y : 39);
    // a narrow window: the row under a reply reaches this corner, make way
    if ([...document.querySelectorAll('[class*="xzv4MW_actions"] > *')].some((e) => {
      const q = e.getBoundingClientRect();
      return q.width && q.right > x - 4 && q.left < x + 48 && q.bottom > y && q.top < r.top;
    })) { pet.hidden = true; rest(); return; }
    pet.hidden = false;
    pet.style.left = `${x}px`;
    pet.style.top = `${y}px`;
    pet.dataset.state = shown(document.querySelector('[data-ds-confirm-btn]')) ? 'ask'
      : document.querySelector('[data-chat-running]') ? 'run' : 'idle';
    if (run && !idle() && (ACTS[run.name] || run.name === 'cups')) leave();
    follow();
  };
  setInterval(place, 250);
  setInterval(() => {
    if (crab || document.hidden || covered || run) return;
    pet.dataset.blink = '1';
    setTimeout(() => delete pet.dataset.blink, 180);
  }, 4200);
  place();
})();
