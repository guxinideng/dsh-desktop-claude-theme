// 聊天模式：在同一个窗口里放 DeepSeek 网页版，和本机的 Agent 界面来回切换。
//
// The web page is a third-party site, so it gets its own view and its own
// storage partition: no preload, no Node, no access to the dsh page or to the
// dshDesktop bridge, and none of the theme scripts. It only covers the area
// below the title strip, where the dsh page keeps the 聊天 / Agent switch.
const { installGlassSwitch } = require('./glass-switch');
const { app, BrowserWindow, WebContentsView, ipcMain, nativeTheme, shell } = require('electron');
const fs = require('fs');
const path = require('path');

const CHAT_URL = 'https://chat.deepseek.com/';
const PARTITION = 'persist:deepseek-web';
const STRIP = 36; // theme.css: body padding-top
const views = new WeakMap();

const read = (name) => fs.readFileSync(path.join(__dirname, name), 'utf8');
const CHAT_JS = read('chat-page.js');
const GLASS_JS = read('glass.js');
// The crab's files exist in a personal build only.
const PET_FILES = ['pet-crab-art.js', 'pet-crab.js', 'chat-pet.js'];
const PET_JS = PET_FILES.every((f) => fs.existsSync(path.join(__dirname, f))) ? PET_FILES.map(read).join('\n') : '';
// The palette is the leading part of theme.css: the light and dark variable
// blocks, up to the first rule that is about dsh's own elements.
const themeCss = read('theme.css');
const PALETTE = themeCss.slice(0, themeCss.indexOf('/* Hide the "预览版"'));
const CHAT_CSS = PALETTE + read('chat-theme.css');

// Same font and weight as the Agent side: both are read from the dsh page.
async function applyFont(win, view) {
  const [stack, faces] = await win.webContents
    .executeJavaScript(
      "[getComputedStyle(document.body).getPropertyValue('--dsw-font-family').trim(), "
      + "(document.getElementById('ds-font-faces') || {}).textContent || '']"
    )
    .catch(() => ['', '']);
  // A font stack only: nothing that could close the declaration.
  if (!stack || /[;{}<>]/.test(stack) || stack + faces === view.dsFont) return;
  view.dsFont = stack + faces;
  const previous = view.dsFontKey;
  view.dsFontKey = await view.webContents.insertCSS(
    `${faces}\nbody { --dsw-font-family: ${stack} !important; }\n`
    + `body, body :not(pre):not(code):not(pre *):not(code *):not(.katex):not(.katex *) { font-family: ${stack} !important; }`
  );
  if (previous) view.webContents.removeInsertedCSS(previous).catch(() => {});
}

// A name and picture of the user's own, shown instead of the account's. It lives
// in the data folder only, so it never ends up in the repository or a build.
let dataDir = '';
function ownProfile() {
  try {
    const p = JSON.parse(fs.readFileSync(path.join(dataDir, 'desktop-profile.json'), 'utf8'));
    if (typeof p.name !== 'string' || !/^data:image\/(png|jpeg);base64,[\w+/=]+$/.test(p.avatar)) return null;
    return { name: p.name.slice(0, 60), avatar: p.avatar };
  } catch {
    return null;
  }
}
const profileScript = (p) => `window.__dsSetProfile && window.__dsSetProfile(${JSON.stringify(p)})`;

// Hands the chat account's name and avatar to the Agent sidebar.
async function shareProfile(win, view) {
  const own = ownProfile();
  if (own) return win.webContents.executeJavaScript(profileScript(own)).catch(() => {});
  const profile = await view.webContents.executeJavaScript('window.__dsProfile || null').catch(() => null);
  if (!profile || typeof profile.name !== 'string') return;
  const clean = {
    name: profile.name.slice(0, 60),
    avatar: typeof profile.avatar === 'string' && profile.avatar.startsWith('https://') ? profile.avatar : '',
  };
  win.webContents.executeJavaScript(`window.__dsSetProfile && window.__dsSetProfile(${JSON.stringify(clean)})`).catch(() => {});
}

// The sign-in pages chat.deepseek.com hands over to; they have to stay in the
// same storage partition, or the login would never reach the chat page.
const SIGN_IN_HOSTS = ['appleid.apple.com', 'open.weixin.qq.com'];

function isDeepSeek(url) {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === 'https:' && (hostname === 'deepseek.com' || hostname.endsWith('.deepseek.com'));
  } catch {
    return false;
  }
}

function staysInApp(url) {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === 'https:'
      && (hostname === 'deepseek.com' || hostname.endsWith('.deepseek.com') || SIGN_IN_HOSTS.includes(hostname));
  } catch {
    return false;
  }
}

function openExternalSafely(url) {
  try {
    const { protocol } = new URL(url);
    if (protocol === 'http:' || protocol === 'https:') shell.openExternal(url);
  } catch {
    // unparseable URL — drop it
  }
}

function createView(win, background) {
  const view = new WebContentsView({
    webPreferences: { partition: PARTITION, sandbox: true, contextIsolation: true, nodeIntegration: false },
  });
  view.setBackgroundColor(background());
  const contents = view.webContents;
  // A page that is not being drawn is not told that macOS went dark or light,
  // and would still be in the old colours when it is shown again.
  const followSystem = () => {
    if (contents.isDestroyed()) return;
    view.setBackgroundColor(background());
    if (!win.isDestroyed()) win.setBackgroundColor(background());
    if (isDeepSeek(contents.getURL())) contents.executeJavaScript(`window.__dsSystemTheme && window.__dsSystemTheme(${nativeTheme.shouldUseDarkColors})`).catch(() => {});
  };
  nativeTheme.on('updated', followSystem);
  contents.once('destroyed', () => nativeTheme.off('updated', followSystem));
  // The login lives in this partition on disk; write it out before quitting.
  app.once('before-quit', () => contents.session.flushStorageData());
  // Both pages share one zoom, or the two sidebars come out in different sizes.
  // The View menu zooms whichever page has focus, so a change made on the chat
  // page carries over to the Agent page; otherwise the Agent page's level wins.
  let zoom = null;
  const syncZoom = () => {
    if (win.isDestroyed()) return;
    const chatLevel = contents.getZoomLevel();
    if (view.dsShown && zoom !== null && chatLevel !== zoom) {
      zoom = chatLevel;
      win.webContents.setZoomLevel(zoom);
    } else {
      zoom = win.webContents.getZoomLevel();
      if (chatLevel !== zoom) contents.setZoomLevel(zoom);
    }
  };
  contents.on('dom-ready', () => {
    // the level Chromium remembered for this site is not the one to keep
    contents.setZoomLevel(win.webContents.getZoomLevel());
    if (!isDeepSeek(contents.getURL())) return;
    view.dsFont = '';
    view.dsFontKey = '';
    contents.insertCSS(CHAT_CSS);
    contents.executeJavaScript(`window.__dsOwnProfile = ${JSON.stringify(ownProfile())};\n${CHAT_JS}`);
    contents.executeJavaScript(GLASS_JS);
    if (PET_JS) contents.executeJavaScript(PET_JS).catch(() => {});
    if (!view.dsShown) setParked(view, true);
    applyFont(win, view);
  });
  // Some sites turn Electron away; present the Chrome it actually is.
  contents.setUserAgent(contents.getUserAgent().replace(/ (?!Chrome|Safari)[^ /]+\/[^ ]+(?= )/g, '').replace(/ Electron\/[^ ]+/, ''));
  // Copying a reply is the only permission the page needs.
  contents.session.setPermissionRequestHandler((_wc, permission, allow) => allow(permission === 'clipboard-sanitized-write'));
  contents.setWindowOpenHandler(({ url }) => {
    // A sign-in popup gets the same sandboxed, preload-free settings.
    if (staysInApp(url) || url === 'about:blank') {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 520,
          height: 700,
          webPreferences: { partition: PARTITION, sandbox: true, contextIsolation: true, nodeIntegration: false, preload: undefined },
        },
      };
    }
    openExternalSafely(url);
    return { action: 'deny' };
  });
  contents.on('will-navigate', (event, url) => {
    if (staysInApp(url)) return;
    event.preventDefault();
    openExternalSafely(url);
  });

  // Hidden means parked just right of the window, not setVisible(false): a
  // hidden view would stop painting, so every switch would start from a blank
  // frame. The view stays laid out and rendered all the time.
  view.dsShown = false;
  const place = () => {
    const [width, height] = win.getContentSize();
    const top = Math.round(STRIP * win.webContents.getZoomFactor());
    view.setBounds({ x: view.dsShown ? 0 : width, y: top, width, height: Math.max(0, height - top) });
  };
  view.dsPlace = place;
  place();
  win.on('resize', place);
  // menu zoom has no event of its own
  const zoomWatch = setInterval(() => {
    if (win.isDestroyed()) return clearInterval(zoomWatch);
    syncZoom();
    checkCard(win, view);
    oneTheme();
    if (view.dsShown && view.getBounds().y !== Math.round(STRIP * win.webContents.getZoomFactor())) place();
  }, 500);
  win.contentView.addChildView(view);
  // A reload of the dsh page brings its switch back in the Agent position.
  win.webContents.on('did-finish-load', () => {
    view.dsShown = false;
    view.dsBare = false; // a fresh page carries no mark
    place();
  });
  contents.loadURL(CHAT_URL);
  return view;
}

// One light/dark setting for the whole window, the Agent page's: a fixed choice
// there holds for the chat page as well, 跟随系统 follows macOS on both.
let themeStamp = -1;
function oneTheme() {
  const file = path.join(dataDir, 'profiles', 'web', 'cordis.patch.yml'); // where dsh keeps it
  let stamp = 0;
  let source = 'system';
  try {
    stamp = fs.statSync(file).mtimeMs;
    if (stamp === themeStamp) return;
    const entry = fs.readFileSync(file, 'utf8').split(/^- /m).find((e) => /^id: ui-theme\s/.test(e)) || '';
    source = (entry.match(/^\s+preference: ["']?(light|dark|system)\b/m) || [])[1] || 'system';
  } catch { /* nothing chosen yet */ }
  themeStamp = stamp;
  if (nativeTheme.themeSource !== source) nativeTheme.themeSource = source;
}

// The strip above the chat view still belongs to the Agent page, and shows the
// top edge of its sidebar card. That edge fits the chat page's own card; where
// there is none (signing in, sidebar folded) it would be a stray line.
function checkCard(win, view) {
  view.webContents
    .executeJavaScript(`!!document.querySelector('[data-ds-side]:not([data-ds-collapsed])')?.offsetWidth`)
    .then((card) => {
      view.dsCard = card;
      markBare(win, view);
    })
    .catch(() => {});
}
function markBare(win, view) {
  const bare = view.dsShown && view.dsCard === false;
  if (bare === view.dsBare || win.isDestroyed()) return;
  view.dsBare = bare;
  win.webContents.executeJavaScript(`document.body.toggleAttribute('data-ds-chat-bare', ${bare})`).catch(() => {});
}

// Parked outside the window the page gets no frames, so a new size or zoom is
// only laid out once it is shown. Its transitions are off until then, or the
// sidebar would be seen folding right after a switch (rule in chat-theme.css).
function setParked(view, parked) {
  clearTimeout(view.dsParkTimer);
  const apply = () => {
    if (view.webContents.isDestroyed()) return;
    view.webContents
      .executeJavaScript(`document.documentElement.toggleAttribute('data-ds-parked', ${parked})`)
      .catch(() => {});
  };
  if (parked) apply();
  else view.dsParkTimer = setTimeout(apply, 400);
}

function showView(win, view) {
  view.dsShown = true;
  markBare(win, view);
  setParked(view, false);
  view.dsPlace();
  // the Agent sidebar can be dragged wider; the chat one takes the same width
  win.webContents
    .executeJavaScript(`document.querySelector('[class*="sidebarCol"]')?.getBoundingClientRect().width || 0`)
    .then((width) => {
      if (width < 180) return; // folded away, keep the last width
      return view.webContents.executeJavaScript(`document.documentElement.style.setProperty('--ds-side-w', '${Math.round(width)}px')`);
    })
    .catch(() => {});
  // The dsh page's font may have been ready later than the preload.
  applyFont(win, view);
  view.webContents.focus();
}

function hideView(win, view) {
  view.dsShown = false;
  markBare(win, view);
  view.dsPlace();
  setParked(view, true);
  win.webContents.focus();
  shareProfile(win, view);
}

function registerChatMode({ isDshSender, background, dshHome }) {
  dataDir = dshHome;
  oneTheme();
  // Preload: as soon as the dsh page has loaded, build the chat view hidden,
  // so the first switch to 聊天 only shows an already-styled page.
  app.on('browser-window-created', (_event, win) => {
    win.webContents.once('did-finish-load', () => {
      if (win.isDestroyed() || views.has(win)) return;
      if (!isDshSender({ senderFrame: win.webContents.mainFrame })) return;
      views.set(win, createView(win, background));
      installGlassSwitch(win);
      // the Agent sidebar should not wait for the chat page to be opened
      const own = ownProfile();
      if (own) setTimeout(() => win.isDestroyed() || win.webContents.executeJavaScript(profileScript(own)).catch(() => {}), 3000);
    });
  });
  ipcMain.handle('dsh-desktop:set-mode', (event, mode) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (!win || !isDshSender(event) || (mode !== 'chat' && mode !== 'agent')) return false;
    let view = views.get(win);
    if (mode === 'chat') {
      if (!view) views.set(win, (view = createView(win, background)));
      // A failed first load (offline) is retried on the next switch.
      else if (!view.webContents.getURL()) view.webContents.loadURL(CHAT_URL);
      showView(win, view);
    } else if (view) {
      hideView(win, view);
    }
    return true;
  });
}

module.exports = { registerChatMode };
