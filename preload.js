const { contextBridge, ipcRenderer, webUtils } = require('electron');

// DSH's own composer has no file picker — its "+" button opens the
// slash-command menu, and attachments only arrive by dragging or pasting
// an image. Everything else (code, docs, logs) has to be referenced by
// path, which the agent then opens with its own filesystem tools. This
// bridge is the minimum needed to add a real "choose a file" button:
// the renderer asks for a native open dialog, and gets back paths only —
// no file contents cross this boundary, and the renderer cannot open a
// dialog for any other purpose.
contextBridge.exposeInMainWorld('dshDesktop', {
  // 'chat' shows the DeepSeek web view over the page, 'agent' hides it.
  // DeepSeek account balance; the API key stays in the main process.
  balance: () => ipcRenderer.invoke('dsh-desktop:balance'),
  // Folder facts for the info panel (git branch, instruction file).
  panelInfo: (cwd) => ipcRenderer.invoke('dsh-desktop:panel-info', cwd),
  // Files and agents of one session, and "show in Finder" for those files.
  sessionOutputs: (id) => ipcRenderer.invoke('dsh-desktop:session-outputs', id),
  revealOutput: (id, file) => ipcRenderer.invoke('dsh-desktop:reveal-output', id, file),
  onSideChunk: (callback) => ipcRenderer.on('dsh-desktop:side-chunk', (_event, id, piece) => callback(id, piece)),
  openDocument: (file) => ipcRenderer.invoke('dsh-desktop:open-document', file),
  revealFolder: (cwd) => ipcRenderer.invoke('dsh-desktop:reveal-folder', cwd),
  gitChanges: (cwd) => ipcRenderer.invoke('dsh-desktop:git-changes', cwd),
  // the page's own clipboard call fails when the window is not focused
  copyText: (text) => ipcRenderer.invoke('dsh-desktop:copy-text', text),
  // A side question about one session; nothing is written back to it.
  sideAsk: (id, messages) => ipcRenderer.invoke('dsh-desktop:side-ask', id, messages),
  setMode: (mode) => ipcRenderer.invoke('dsh-desktop:set-mode', mode),
  pickFiles: () => ipcRenderer.invoke('dsh-desktop:pick-files'),
  pickFolders: () => ipcRenderer.invoke('dsh-desktop:pick-folders'),
  // Only for paths returned by pickFiles. Main process checks the path is in
  // that approved set and is a supported image; returns { ok, name, mime, base64 }.
  readPickedImage: (p) => ipcRenderer.invoke('dsh-desktop:read-picked-image', p),
  // Electron 43 removed File.path; webUtils is the only way to get a path.
  // Returns just the path string, never file contents.
  getPathForFile: (file) => {
    try { return webUtils.getPathForFile(file) || ''; } catch (_) { return ''; }
  },
  // Archived-sessions page. The list is read-only; apply runs restore or
  // delete behind a native confirm dialog in the main process.
  archivedList: () => ipcRenderer.invoke('dsh-desktop:archived-list'),
  archivedApply: (action, ids) => ipcRenderer.invoke('dsh-desktop:archived-apply', action, ids),
  // Cleanup page. cleanupInfo is read-only. cleanupApply(kind) confirms with a
  // native dialog in the main process before deleting; kind is whitelisted there.
  cleanupInfo: () => ipcRenderer.invoke('dsh-desktop:cleanup-info'),
  cleanupApply: (kind) => ipcRenderer.invoke('dsh-desktop:cleanup-apply', kind),
});

// Right sidebar: dsh opens it at 45% of the window, far wider than its two
// entries need. Give it a narrow width once; dragging it afterwards sticks.
try {
  const FLAG = 'ds-rightbar-width-applied';
  if (!window.localStorage.getItem(FLAG)) {
    const KEY = 'dsh.layout.widths';
    const saved = JSON.parse(window.localStorage.getItem(KEY) || 'null') || { sidebar: 280 };
    saved.rightbar = 320;
    window.localStorage.setItem(KEY, JSON.stringify(saved));
    window.localStorage.setItem(FLAG, '1');
  }
} catch (e) {
  // Storage not available yet: dsh keeps its own default.
}

// The right panel lists background jobs and sub-agents through dsh's own page
// services (live output, stop, open). They are only handed to dsh's modules, so
// pass them on when its jobs module starts. Runs before any page script; if a
// later dsh changes this, the panel falls back to the session log.
try {
  contextBridge.executeInMainWorld({
    func: () => {
      let loader;
      const wrap = (registration) => {
        if (!registration || registration.id !== '@deepseek-ai/dsh-client-ui-jobs') return registration;
        const factory = registration.factory;
        return {
          ...registration,
          factory: (...args) => {
            const mod = factory(...args);
            const apply = mod.apply;
            mod.apply = (ctx, ...rest) => {
              try {
                ctx.inject(['jobs', 'sessions', 'uiWorkspace', 'sidebarRight', 'remote', 'remote.commands'], (scope) => { window.__dsKit = scope; });
              } catch (e) { console.warn('[dsh-desktop] page services', e); }
              return apply(ctx, ...rest);
            };
            return mod;
          },
        };
      };
      Object.defineProperty(window, '__ModuleLoader__', {
        configurable: true,
        get: () => loader,
        set: (value) => {
          loader = value;
          let load = value.load;
          Object.defineProperty(value, 'load', {
            configurable: true,
            enumerable: true,
            get: () => function (registration) { return load.call(this, wrap(registration)); },
            set: (next) => { load = next; },
          });
        },
      });
    },
  });
} catch (e) {
  console.warn('[dsh-desktop] page services', e);
}
