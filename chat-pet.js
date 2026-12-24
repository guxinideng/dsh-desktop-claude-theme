// The crab on the chat page (personal build only, drawn by pet-crab.js). This
// file says where it stands there and what the site is doing. It only looks at
// the page; if the site changes and a sign is no longer found, the crab simply
// idles.
(() => {
  const CRAB = window.__dsCrab;
  if (window.__dsChatPet || !CRAB) return;
  window.__dsChatPet = true;
  const STOP = 'M2 4.88'; // the square the send button turns into while a reply comes in
  const PARTY_MS = 2800;

  const style = document.createElement('style');
  style.textContent = '#ds-pet { position: fixed; z-index: 5; cursor: pointer; } #ds-pet[hidden] { display: none; }';
  document.head.appendChild(style);
  const pet = document.createElement('div');
  pet.id = 'ds-pet';
  pet.setAttribute('aria-hidden', 'true');
  pet.hidden = true;
  document.body.appendChild(pet);

  // ---- Keeping clear of text and controls ----
  const SOLID = 'button,a,img,video,input,textarea,pre,table,[role="button"],[contenteditable="true"],[data-ds-composer]';
  function taken(x, y) {
    for (const el of document.elementsFromPoint(x, y)) {
      if (el === pet || pet.contains(el)) continue;
      if (el.closest(SOLID)) return true;
      for (const n of el.childNodes) {
        if (n.nodeType !== 3 || !n.data.trim()) continue;
        const range = document.createRange(); range.selectNodeContents(n);
        for (const q of range.getClientRects()) if (x > q.left - 3 && x < q.right + 3 && y > q.top - 2 && y < q.bottom + 2) return true;
      }
    }
    return false;
  }
  let foot = { x: 0, y: 0 };
  function fits(name) {
    const [left, right, up] = CRAB.room(name);
    if (foot.y - up < 4 || foot.x + right > innerWidth - 4) return false;
    for (let y = -up; y <= -2; y += 8) for (let x = -left; x <= right; x += 8) if (taken(foot.x + x, foot.y + y)) return false;
    return true;
  }

  let party = 0;
  const crab = CRAB.attach(pet, { fits, touched: () => { const was = Date.now() < party; party = 0; return was; } });

  // ---- What the site is doing ----
  const sendButton = () => [...document.querySelectorAll('.ds-button--circle.ds-button--primary')].findLast((b) => b.getClientRects().length);
  const replying = (b) => !!b?.querySelector('path')?.getAttribute('d')?.startsWith(STOP);
  let busy = '', stopped = false; // busy: the conversation a reply is coming into
  function doing() {
    const now = Date.now();
    if (replying(sendButton())) {
      if (!busy) stopped = false;
      busy = location.pathname; party = 0;
      const last = document.querySelector('.ds-virtual-list-visible-items')?.lastElementChild;
      const head = last && [...last.querySelectorAll('span')].find((e) => !e.children.length && e.textContent.trim());
      return !head || /^正在思考|^Thinking/.test(head.textContent.trim()) ? 'think' : 'code';
    }
    if (busy) {
      if (!stopped && busy === location.pathname) party = now + PARTY_MS; // once round, then it is over
      busy = '';
    }
    return now < party ? 'done' : '';
  }
  document.addEventListener('click', (e) => { const b = e.target.closest?.('.ds-button--circle.ds-button--primary'); if (b && replying(b)) stopped = true; }, true);

  let quietSince = Date.now(), lastKey = 0, clearSince = 0;
  document.addEventListener('mousemove', () => { quietSince = Date.now(); }, { passive: true, capture: true });
  document.addEventListener('keydown', () => { quietSince = lastKey = Date.now(); }, true);
  const away = () => { pet.hidden = true; crab.stop(); };
  function place() {
    if (document.hidden || document.documentElement.hasAttribute('data-ds-parked')) { crab.stop(); return; }
    const card = document.querySelector('[data-ds-composer]');
    if (!card || !card.getClientRects().length || [...document.querySelectorAll('[role="dialog"],.ds-modal')].some((e) => e.getClientRects().length)) { away(); return; }
    const r = card.getBoundingClientRect(), x = Math.round(r.right - 63), y = Math.round(r.top) - CRAB.FOOT.y;
    foot = { x: x + CRAB.FOOT.x, y: y + CRAB.FOOT.y };
    const what = doing();
    // scrolled up, the conversation runs right behind it: make way
    if (!crab.state().held && [6, 18, 30].some((dx) => [5, 16].some((dy) => taken(x + dx, y + dy)))) { clearSince = 0; away(); return; }
    clearSince ||= Date.now();
    if (pet.hidden && Date.now() - clearSince < 500) return;
    pet.hidden = false;
    pet.style.left = `${x}px`;
    pet.style.top = `${y}px`;
    crab.show(what, { quietSince, lastKey });
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) crab.stop(); });
  setInterval(place, 250);
  place();
  window.__dsPet = crab;
})();
