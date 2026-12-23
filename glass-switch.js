// Lays the native Liquid Glass 聊天 / Agent switch (native/glass-switch.swift)
// over the page's own switch, which stays in place, invisible: it gives the
// position and does the switching. Without the native module it is simply shown.
const path = require('path');
const { powerMonitor } = require('electron');

const READ = `(() => {
  const box = document.getElementById('ds-mode-switch');
  if (!box) return null;
  box.style.opacity = '0';
  const r = box.getBoundingClientRect();
  const on = box.querySelector('[aria-pressed="true"]');
  return { x: r.left, y: r.top, w: r.width, h: r.height, side: on && on.dataset.mode === 'chat' ? 0 : 1,
    dark: document.body.hasAttribute('data-ds-dark-theme'), covered: !!document.querySelector('[aria-modal="true"]') };
})()`;

function installGlassSwitch(win) {
  if (process.platform !== 'darwin') return;
  let addon;
  try {
    addon = require(path.join(__dirname, 'native', 'build', 'glass_switch.node'));
  } catch (e) {
    console.warn('[glass-switch]', e.message);
    return;
  }
  const contents = win.webContents;
  // done while nobody is typing, as it briefly holds the app
  const warm = setInterval(() => {
    if (!win.isDestroyed() && powerMonitor.getSystemIdleTime() < 2 && win.isFocused()) return;
    clearInterval(warm);
    if (addon.warmOpenPanel) addon.warmOpenPanel();
  }, 1500);
  // right after a native click the page has not caught up yet
  let picked = { side: 1, until: 0 };
  addon.attach(win.getNativeWindowHandle(), (side) => {
    picked = { side, until: Date.now() + 700 };
    if (win.isDestroyed()) return;
    contents
      .executeJavaScript(`document.querySelector('#ds-mode-switch button[data-mode="${side === 0 ? 'chat' : 'agent'}"]')?.click()`)
      .catch(() => {});
  });
  let busy = false;
  const timer = setInterval(async () => {
    if (win.isDestroyed()) return clearInterval(timer);
    if (busy) return;
    busy = true;
    const s = await contents.executeJavaScript(READ).catch(() => null);
    busy = false;
    if (!s || win.isDestroyed()) return;
    const z = contents.getZoomFactor();
    const side = Date.now() < picked.until ? picked.side : s.side;
    addon.place(s.x * z, s.y * z, s.w * z, s.h * z, side, s.dark ? 1 : 0, s.covered && side === 1 ? 1 : 0);
  }, 200);
}

module.exports = { installGlassSwitch };
