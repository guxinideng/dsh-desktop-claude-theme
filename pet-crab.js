// The crab in place of the whale, when its artwork is there (pet-crab-art.js,
// personal build only). pet.js still says where it stands and what the agent is
// doing; this file draws that and handles the mouse.
// Click: another trick. Drag: lifted, and dropped back in its place.
(() => {
  const ART = window.__dsCrabArt;
  if (window.__dsCrab || !ART) return;
  const CELL = 1.5, W = 36, H = 24; // px per pixel of the drawing; its body standing
  const REACH = 42, TALL = 38;      // cells to each side of its middle, and up
  const FOR = { think: 'Thinking', code: 'Laptop', files: 'Book', ask: 'HoldUp', done: 'ConfettiHappy', crash: 'Facepalm' };
  const TRICKS = ['Snowboarding', 'Coffee', 'Fishing', 'Skateboard', 'Waving', 'Headphones', 'Bubble', 'Juggling', 'Kite', 'Heart',
    'BreakDancing', 'Hula', 'Soccer', 'Astronaut', 'Bike', 'Scooter', 'HulaHoop', 'Rainbow', 'Flipping', 'Shades', 'Snowman', 'Gift',
    'IceSkating', 'Rose', 'Meditating'].filter((n) => ART[n]);
  const URGENT = ['ask', 'done', 'crash']; // these you should see at once, and nothing plays over them
  const REST_MS = 3500, SLEEP_AFTER_MS = 3 * 60 * 1000;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const style = document.createElement('style');
  style.textContent = `
    #ds-pet[data-crab] { width: ${W}px; height: ${H}px; touch-action: none; }
    #ds-pet[data-crab] canvas { position: absolute; left: 50%; bottom: 0; pointer-events: none; transform-origin: 50% calc(100% - ${H}px); }
  `;
  document.head.appendChild(style);

  let cached = '', frames = [];
  function framesOf(name) {
    if (cached === name) return frames;
    const cells = [...ART[name].base];
    frames = [cells.join('')];
    for (const delta of ART[name].deltas) {
      for (const change of delta.split(',')) if (change) cells[parseInt(change.slice(0, -1), 36)] = change.slice(-1);
      frames.push(cells.join(''));
    }
    cached = name;
    return frames;
  }

  // fits(name): would it cover text or a button up there? touched(): it was
  // clicked, and says whether that ended the celebration.
  function attach(pet, { fits, touched }) {
    pet.textContent = '';
    pet.dataset.crab = '1';
    const canvas = document.createElement('canvas'), c = canvas.getContext('2d');
    pet.appendChild(canvas);
    let now = null;   // { name, at, until }: until = 'loop' repeats, 'end' plays through once
    let want = null, wantName = '', timer = 0, checked = 0, recent = [], held = null, trickAt = 0, queued = '';
    const planTrick = () => { trickAt = Date.now() + 45000 + Math.random() * 40000; };
    planTrick();

    function paint() {
      const a = ART[now.name], frame = framesOf(now.name)[now.at], dpr = devicePixelRatio || 1;
      const cell = Math.max(1, Math.round(CELL * dpr)); // whole device pixels, so its edges stay sharp
      const w = REACH * 2 * cell, h = TALL * cell;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
        canvas.style.width = `${w / dpr}px`; canvas.style.height = `${h / dpr}px`; canvas.style.marginLeft = `${-w / dpr / 2}px`;
      }
      c.clearRect(0, 0, w, h);
      for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w;) {
        const color = frame[y * a.w + x];
        let n = 1;
        while (x + n < a.w && frame[y * a.w + x + n] === color) n++;
        if (color !== '.') { c.fillStyle = a.colors[parseInt(color, 36)]; c.fillRect((REACH - a.x + x) * cell, (TALL - a.h + y) * cell, n * cell, cell); }
        x += n;
      }
      pet.dataset.shows = now.name;
    }
    const later = (ms) => { clearTimeout(timer); timer = setTimeout(step, ms); };
    function begin(name, until) {
      now = { name, at: 0, until, since: Date.now() };
      if (calm.matches) { // one still picture of what is going on
        const { loop } = ART[name];
        now.at = loop ? Math.floor((loop[0] + loop[1]) / 2) : FOR.think === name ? 14 : 0;
        clearTimeout(timer); paint(); return;
      }
      paint(); later(1000 / ART[name].fps);
    }
    function step() {
      const a = ART[now.name], last = framesOf(now.name).length - 1;
      let at = now.at + 1;
      if (now.until === 'loop' && a.loop && at >= a.loop[1]) at = a.loop[0];
      if (at > last) return ended();
      now.at = at; paint();
      later(1000 / a.fps / (now.until === 'leave' ? 2 : 1));
    }
    function ended() {
      if (queued) { const name = queued; queued = ''; return begin(name, 'end'); }
      if (now.until === 'loop') return begin(now.name, 'loop');
      if (wantName) return begin(wantName, 'loop');
      begin('LookingAround', 'end');
      if (!calm.matches) later(REST_MS); // stands a while before it looks around again
    }
    // On to what is wanted now: at once if it matters, else it first puts away
    // what it holds.
    function turn(urgent) {
      const a = now && ART[now.name];
      queued = '';
      if (!urgent && !calm.matches && now.until === 'loop' && a.loop && now.at >= a.loop[0]) { now.until = 'leave'; now.at = Math.max(now.at, a.loop[1]); return; }
      if (wantName) begin(wantName, 'loop'); else { now = { until: 'end' }; ended(); }
    }
    function trick(asked) {
      planTrick();
      if (calm.matches) return;
      const room = TRICKS.filter((n) => fits(n) && n !== recent.at(-1)), fresh = room.filter((n) => !recent.includes(n));
      const free = fresh.length ? fresh : room; // little space can leave only a few to choose from
      const name = free[Math.floor(Math.random() * free.length)] || (asked ? 'Jumping' : '');
      if (!name) return;
      recent = [...recent, name].slice(-15);
      const { loop } = ART[now.name];
      if (asked || !wantName) return begin(name, 'end');
      queued = name; // busy: it puts its things away first, and goes back to them after
      if (loop) { now.until = 'leave'; now.at = Math.max(now.at, loop[1]); }
    }
    const playing = () => now && TRICKS.includes(now.name);

    // Called four times a second with what the agent is doing ('' = nothing).
    function show(next, seen) {
      if (held) return;
      const quiet = Date.now();
      const asleep = !next && quiet - Math.max(seen.quietSince, seen.lastKey) > SLEEP_AFTER_MS;
      const key = next || (asleep ? 'sleep' : '');
      if (now && key === want) {
        if (quiet - checked > 1000) { // text may have come up to it, or made way
          checked = quiet;
          const name = asleep ? 'VSCodeSleep' : FOR[next] || '';
          if (playing() && !fits(now.name)) { turn(true); return; }
          if (wantName && !fits(wantName)) { wantName = ''; if (!playing()) turn(true); return; }
          if (name && !wantName && !playing() && quiet - now.since > 3000 && fits(name)) { wantName = name; turn(true); return; }
        }
        if (quiet >= trickAt && !asleep && !queued && !playing() && !URGENT.includes(next)) trick(false);
        return;
      }
      let name = asleep ? 'VSCodeSleep' : FOR[next] || '';
      if (name && !fits(name)) name = ''; // no room for it: it just stands there
      const first = !now;
      want = key; wantName = name; checked = quiet;
      if (first) { if (name) begin(name, 'loop'); else { now = { until: 'end' }; ended(); } }
      else if (URGENT.includes(next)) turn(true);
      else if (!asleep && (playing() || queued)) return; // let it finish, what is wanted now comes next
      else turn(false);
    }
    function stop() { // hidden or covered: nothing moves, nothing runs
      if (held) drop(true);
      clearTimeout(timer); timer = 0; now = null; want = null; queued = '';
    }

    // ---- The mouse ----
    let press = null;
    const put = (x, y, turned) => { canvas.style.transform = x || y || turned ? `translate(${x}px,${y}px) rotate(${turned}rad)` : ''; };
    function lift() {
      clearTimeout(timer);
      now = { name: 'Jumping', at: 8, until: 'end' }; paint(); // arms up
      held = { x: 0, y: 0, a: 0, spin: 0, fall: 0, last: performance.now() };
      pet.dataset.held = '1';
      held.raf = requestAnimationFrame(carry);
    }
    function carry(t) {
      const h = held;
      if (!h) return;
      const dt = Math.min(0.034, (t - h.last) / 1000); h.last = t;
      if (press) {
        const x = h.x + (press.dx - h.x) * Math.min(1, dt * 24), vx = dt ? (x - h.x) / dt : 0;
        h.x = x; h.y += (press.dy - h.y) * Math.min(1, dt * 24);
        if (!calm.matches) { h.spin += (-h.a * 60 - h.spin * 5 + Math.max(-900, Math.min(900, vx)) * 0.05) * dt; h.a += h.spin * dt; }
      } else {
        h.fall += 1500 * dt; h.y += h.fall * dt;
        h.x += -h.x * Math.min(1, dt * 9); h.a += -h.a * Math.min(1, dt * 9);
        if (h.y >= 0) { h.y = 0; h.fall *= -0.35; if (Math.abs(h.fall) < 60) h.fall = 0; }
        if (calm.matches || (!h.fall && Math.abs(h.x) < 1)) { drop(); return; }
      }
      put(h.x, h.y, h.a);
      h.raf = requestAnimationFrame(carry);
    }
    function drop(silent) {
      cancelAnimationFrame(held.raf); held = null; press = null;
      delete pet.dataset.held; put(0, 0, 0);
      if (!silent) turn(true);
    }
    pet.addEventListener('mousedown', (e) => e.preventDefault()); // keep the caret in the composer
    pet.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      if (held) { held.fall = 0; press = { x: e.clientX - held.x, y: e.clientY - held.y, dx: held.x, dy: held.y }; return; }
      pet.setPointerCapture(e.pointerId);
      press = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
    });
    window.addEventListener('pointermove', (e) => {
      if (!press) return;
      if (!(e.buttons & 1)) { release({ type: 'pointercancel' }); return; } // let go where we could not see it
      press.dx = e.clientX - press.x; press.dy = e.clientY - press.y;
      if (!held && now && Math.hypot(press.dx, press.dy) > 6) lift();
    }, true);
    function release(e) {
      if (!press) return;
      press = null;
      if (held || e.type === 'pointercancel' || !now) return;
      if (touched()) return;
      if (want === 'ask') return;
      trick(true);
    }
    window.addEventListener('pointerup', release, true);
    window.addEventListener('pointercancel', release, true);
    window.addEventListener('blur', () => release({ type: 'pointercancel' }));
    pet.addEventListener('contextmenu', (e) => e.preventDefault());
    calm.addEventListener('change', stop); // the next show() starts it the right way

    return { show, stop, state: () => ({ ...now, want, held: !!held }), begin: (n) => begin(n, 'end') };
  }

  window.__dsCrab = {
    attach, FOOT: { x: W / 2, y: H },
    room: (name) => { const a = ART[name]; return [a.x * CELL, (a.w - a.x) * CELL, a.h * CELL]; },
  };
})();
