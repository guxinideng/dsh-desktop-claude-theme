(() => {
  // Right-side info panel: a list button next to the native right-sidebar
  // toggle opens a 320px panel that slides in like the sidebar and is
  // mutually exclusive with it. Reads only; no message is sent to the model.

  if (window.__dshInfoPanel) {
    try { window.__dshInfoPanel.destroy(); } catch (_) {}
  }

  const BTN_ID = 'dsh-info-btn';
  const PANEL_ID = 'dsh-info-panel';
  const STYLE_ID = 'dsh-info-style';
  const WIDTH = 320;
  const NATIVE_OPEN_SEL = 'button[aria-label="打开右侧边栏"]';
  const NATIVE_CLOSE_SEL = '[aria-label="收起右侧边栏"]';
  const TRIGGER_SEL = '[class*="JObwrW_trigger"]';
  const TICK_MS = 1000;
  const FOLDER_REFRESH_MS = 5000;

  let isOpen = false;
  let timer = null;
  let obsTimer = null;
  let cwd = null;
  let folderInfo = null;
  let folderAt = 0;
  let folderReq = 0;
  let lastHtml = '';

  const css = `
#${PANEL_ID}{box-sizing:border-box;width:100%;height:100%;padding:18px 20px;overflow:auto;scrollbar-width:none;
  color:var(--dsw-alias-label-primary,#2b2a27);font-size:13px;line-height:1.45;outline:none;user-select:none}
body[data-ds-view] [class*="geFEbW_guide"]{display:none!important}
[data-ds-view-el][data-ds-over]{position:absolute!important;top:48px;left:0;right:0;bottom:0;height:auto!important;z-index:20;background:var(--dsw-alias-bg-base);border-left:.5px solid var(--dsw-alias-border-l2)}
/* its lower edge fades out, so the tab it lies over must not be there to see */
[class*="P3OORG_panelBody"]:has(> [data-ds-over]) [class*="P3OORG_tabBody"]{visibility:hidden}
/* dsh lets the pointer through this layer to the tab below; not while a view of ours is on it */
[data-ds-view-el]{pointer-events:auto!important}
/* dsh hides its own tabs when the panel is shut, not a view of ours lying over them */
[data-sidebar-right-panel]:not([data-sidebar-right-open="true"]) [data-ds-view-el]{display:none!important}
body[data-ds-perm] [role="menu"]:not([data-ds-placed]){visibility:hidden!important}
/* dsh's own floating 环境 card repeats this view and has no button left. */
[class*="_4AvF3W_panel"]{display:none!important}
.ds-guide-box{display:flex;flex-direction:column;align-items:center;gap:4px;width:100%}
.ds-guide-box button{display:flex;align-items:center;gap:12px;width:240px;max-width:100%;height:40px;box-sizing:border-box;padding:0 12px;border:0;border-radius:10px;background:none;color:var(--dsw-alias-label-primary);font:inherit;font-size:14px;cursor:pointer;text-align:left}
.ds-guide-box button:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05))}
.ds-guide-box .dsh-counts{color:var(--dsw-alias-label-secondary,#6f6a60);font-size:13px;margin-left:-2px}
[class*="geFEbW_guide"] [class*="geFEbW_entryIcon"],[class*="geFEbW_guide"] [class*="zjup-W_icon"]{color:var(--dsw-alias-label-primary)}
#ds-add-menu{position:fixed;z-index:1000;width:264px;box-sizing:border-box;padding:6px;gap:0;border-radius:14px;background:var(--dsw-alias-bg-overlay,var(--dsw-alias-bg-base,#fff));border:.5px solid var(--dsw-alias-border-l2);box-shadow:0 10px 32px rgba(0,0,0,.13)}
#ds-add-menu button{width:100%;height:36px;padding:0 10px}
#ds-add-menu hr{width:calc(100% - 20px);margin:6px 10px;border:0;border-top:.5px solid var(--dsw-alias-border-l2)}
.ds-guide-box svg{flex:none;width:16px;height:16px;fill:none;stroke:var(--dsw-alias-label-primary);stroke-width:1.1;stroke-linecap:round;stroke-linejoin:round}
.ds-guide-box .dsh-keys{margin-left:auto;display:flex;gap:3px}
.ds-guide-box kbd,[class*="geFEbW_guide"] kbd{border:0;background:none;padding:0;min-width:0;font:inherit;font-family:-apple-system,system-ui,sans-serif!important;font-size:13.5px!important;color:var(--dsw-alias-label-secondary,#6f6a60)!important}
.dsh-add{color:#2f7d32}.dsh-del{color:#b3403a}
#${PANEL_ID} .dsh-item{display:flex;align-items:center;gap:8px;width:100%;margin:0;padding:6px 8px;border:0;border-radius:8px;background:none;color:inherit;font:inherit;text-align:left}
#${PANEL_ID} button.dsh-item{cursor:pointer}
#${PANEL_ID} button.dsh-item:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05))}
#${PANEL_ID} .dsh-item svg{flex:none;width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.1;stroke-linecap:round;stroke-linejoin:round}
#${PANEL_ID} .dsh-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#${PANEL_ID} .dsh-state{flex:none;color:var(--dsw-alias-label-caption,#8a857a)}
#${PANEL_ID} .dsh-more{padding:4px 8px;border:0;background:none;color:var(--dsw-alias-label-caption,#8a857a);font:inherit;cursor:pointer}
#${PANEL_ID} *{outline:none;box-sizing:border-box}
#${PANEL_ID} .dsh-sec{margin:0 0 22px}
#${PANEL_ID} .dsh-h{font-size:13px;color:var(--dsw-alias-label-caption,var(--dsw-alias-label-secondary,#8a857a));margin:0 0 8px;font-weight:500}
#${PANEL_ID} .dsh-row{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:5px 0}
#${PANEL_ID} .dsh-k{color:var(--dsw-alias-label-secondary,#6f6a60);flex:none}
#${PANEL_ID} .dsh-v{color:var(--dsw-alias-label-primary,#2b2a27);text-align:right;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#${PANEL_ID} .dsh-v.dsh-muted{color:var(--dsw-alias-label-caption,#8a857a)}
#${PANEL_ID} .dsh-big{font-size:20px;font-weight:500;margin:2px 0 6px;color:var(--dsw-alias-label-primary,#2b2a27)}
#${PANEL_ID} .dsh-bar{display:flex;height:6px;border-radius:3px;overflow:hidden;background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.07));margin:6px 0 10px}
#${PANEL_ID} .dsh-bar i{display:block;height:100%}
#${PANEL_ID} .dsh-dot{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:7px;vertical-align:0}
#${PANEL_ID} .dsh-empty{color:var(--dsw-alias-label-caption,#8a857a);padding:6px 0}
#${PANEL_ID}{padding-bottom:44px;-webkit-mask-image:linear-gradient(#000 calc(100% - 40px),transparent)}
#${PANEL_ID} button.dsh-row{width:100%;margin:0;padding-left:0;padding-right:0;border:0;background:none;color:inherit;font:inherit;cursor:pointer}
#${PANEL_ID} .dsh-h{display:flex;justify-content:space-between;align-items:baseline}
#${PANEL_ID} .dsh-act{margin:0;padding:0;border:0;background:none;color:var(--dsw-alias-label-secondary,#6f6a60);font:inherit;font-size:13px;cursor:pointer}
#${PANEL_ID} .dsh-act:hover,#${PANEL_ID} button.dsh-row:hover .dsh-v{text-decoration:underline;text-underline-offset:3px}
#${PANEL_ID} .dsh-ctx{display:block;width:100%;margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
#${PANEL_ID} .dsh-ctx .dsh-row{align-items:baseline;padding:0}
#${PANEL_ID} .dsh-item{margin-left:-8px;width:calc(100% + 16px)}
#${PANEL_ID} .dsh-line{display:flex;align-items:center;gap:2px}
#${PANEL_ID} .dsh-line .dsh-item{flex:1;min-width:0;width:auto}
#${PANEL_ID} .dsh-stop{flex:none;display:flex;align-items:center;justify-content:center;width:28px;height:28px;margin:0 -8px 0 0;padding:0;border:0;border-radius:8px;background:none;color:inherit;cursor:pointer}
#${PANEL_ID} .dsh-stop:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05))}
#${PANEL_ID} .dsh-stop i{width:10px;height:10px;border-radius:2.5px;background:currentColor}
#${PANEL_ID} .dsh-bad{color:#b3403a}
#${PANEL_ID}[data-job]{display:flex;flex-direction:column}
#${PANEL_ID} .dsh-back{display:flex;align-items:center;gap:6px;margin:0 0 14px;padding:0;border:0;background:none;color:var(--dsw-alias-label-secondary,#6f6a60);font:inherit;cursor:pointer}
#${PANEL_ID} .dsh-back svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.2;stroke-linecap:round;stroke-linejoin:round}
#${PANEL_ID} .dsh-code{margin:0 0 12px;font:12.5px/1.6 ui-monospace,Menlo,monospace;white-space:pre-wrap;overflow-wrap:anywhere;user-select:text}
#${PANEL_ID} .dsh-cmd{flex:none;max-height:30%;overflow:auto;scrollbar-width:none;padding:10px 12px;border-radius:10px;background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05))}
#${PANEL_ID} .dsh-out{flex:1;min-height:0;overflow:auto;scrollbar-width:none;margin:0}
#${BTN_ID}{cursor:pointer;border-radius:8px!important;display:inline-flex;align-items:center;justify-content:center}
#${BTN_ID}:hover,#${BTN_ID}[data-ds-open]{background:#e5e5e5!important}
body[data-ds-dark-theme] #${BTN_ID}:hover,body[data-ds-dark-theme] #${BTN_ID}[data-ds-open]{background:rgba(255,255,255,.12)!important}
#${BTN_ID}:focus,#${BTN_ID}:focus-visible{outline:none;box-shadow:none}
`;

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = css;
    document.head.appendChild(st);
  }

  // The native close button stays in the DOM when the sidebar is shut, so
  // "open" means it is on screen.
  function nativeOpen() {
    const p = document.querySelector('[class*="P3OORG_panel"]');
    return !!p && p.getAttribute('data-sidebar-right-open') === 'true';
  }

  function closeNative() {
    const nodes = [...document.querySelectorAll(NATIVE_CLOSE_SEL)];
    const visible = nodes.find((b) => {
      const r = b.getBoundingClientRect();
      return r.width > 0 && r.x >= 0 && r.x < window.innerWidth - 1;
    });
    if (visible) visible.click();
  }

  // Read the live pressure and breakdown from the ContextMeter's React
  // hooks, picked by shape. Returns null when the meter is not rendered.
  function readMeter() {
    const t = document.querySelector(TRIGGER_SEL);
    if (!t) return null;
    const key = Object.keys(t).find((k) => k.startsWith('__reactFiber'));
    if (!key) return null;
    let f = t[key];
    let cm = null;
    while (f) {
      if (typeof f.type === 'function' && f.type.name === 'ContextMeter') { cm = f; break; }
      f = f.return;
    }
    if (!cm) return null;
    const pick = (fi) => {
      let pressure = null;
      let breakdown = null;
      let h = fi.memoizedState;
      let i = 0;
      while (h && i++ < 80) {
        const v = h.memoizedState;
        if (v && typeof v === 'object') {
          if ('contextWindow' in v) pressure = v;
          if ('systemTokens' in v && 'messageTokens' in v) breakdown = v;
        }
        h = h.next;
      }
      return { pressure, breakdown };
    };
    let r = pick(cm);
    const used = (p) => (p ? (p.projectedTokens ?? p.pressureTokens) : undefined);
    const ok = (p) => p && used(p) !== undefined && p.contextWindow > 0;
    if (!ok(r.pressure) && cm.alternate) r = pick(cm.alternate);
    if (!ok(r.pressure)) return null;
    const usedTokens = used(r.pressure);
    return {
      usedTokens,
      contextWindow: r.pressure.contextWindow,
      percent: Math.min(100, Math.round((usedTokens / r.pressure.contextWindow) * 100)),
      breakdown: r.breakdown,
    };
  }

  // Working folder of the open session: the first absolute path held by the
  // nearest React ancestors of the meter. Main validates it as a directory.
  function readCwd() {
    const own = kit()?.sessions.list.getSnapshot().byId[sessionId()];
    const dir = own && (own.projectionValues?.workingDirectory || own.cwd);
    if (typeof dir === 'string' && dir.startsWith('/')) return dir;
    const t = document.querySelector(TRIGGER_SEL);
    if (!t) return null;
    const key = Object.keys(t).find((k) => k.startsWith('__reactFiber'));
    if (!key) return null;
    let f = t[key];
    for (let n = 0; f && n < 200; n++, f = f.return) {
      const srcs = [f.memoizedProps];
      let h = f.memoizedState;
      let i = 0;
      while (h && i++ < 40) { srcs.push(h.memoizedState); h = h.next; }
      for (const s of srcs) {
        if (!s || typeof s !== 'object') continue;
        let vals = [];
        try { vals = [s, s.current].filter((x) => x && typeof x === 'object'); } catch (_) { continue; }
        for (const o of vals) {
          let entries = [];
          try { entries = Object.values(o); } catch (_) { continue; }
          for (const v of entries) {
            try {
              if (typeof v === 'string' && /^\/(Users|private|Volumes)\//.test(v)) return v;
              if (v && typeof v === 'object' && typeof v.value === 'string' && /^\/(Users|private|Volumes)\//.test(v.value)) return v.value;
            } catch (_) {}
          }
        }
      }
    }
    return null;
  }

  function composerText() {
    const acc = document.querySelector('button[aria-label^="访问模式"]');
    const model = document.querySelector('button[aria-label^="选择模型"]');
    let permission = '—';
    let modelName = '—';
    let reasoning = '';
    if (acc) {
      const m = /当前[：:]\s*(.+)$/.exec(acc.getAttribute('aria-label') || '');
      if (m) permission = m[1].trim();
    }
    if (model) {
      const label = model.getAttribute('aria-label') || '';
      const m = /当前\s*([^，,]+)/.exec(label);
      if (m) modelName = m[1].trim();
      const r = /推理等级\s*(\S+)/.exec(label);
      if (r) reasoning = r[1];
    }
    let mode = '—';
    const panel = document.getElementById(PANEL_ID);
    const modeEl = [...document.querySelectorAll('button,span,div')].find((el) => {
      if (panel && panel.contains(el)) return false;
      if (el.children.length > 2) return false;
      const tx = el.textContent.trim();
      return /^(标准|创造)模式$/.test(tx);
    });
    if (modeEl) mode = modeEl.textContent.trim();
    return { permission, model: modelName, reasoning, mode };
  }

  function fmtTokens(v) {
    const scaled = (c) => (c >= 100 ? String(Math.round(c)) : String(Math.round(c * 10) / 10));
    if (v < 1000) return String(v);
    if (v < 1e6) return scaled(v / 1000) + 'K';
    return (Math.round(v / 1e5) / 10).toFixed(1) + 'M';
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function row(k, v, muted) {
    return `<div class="dsh-row"><span class="dsh-k">${esc(k)}</span><span class="dsh-v${muted ? ' dsh-muted' : ''}">${esc(v)}</span></div>`;
  }

  // One line and the bar; a click lists what takes the space.
  let ctxOpen = false;
  let compact = ''; // '' | 'ask' | 'busy' | a result to show
  let compactTimer = null;
  function contextSection(meter) {
    if (!meter) return '';
    const used = meter.usedTokens;
    const win = meter.contextWindow;
    const b = meter.breakdown;
    const parts = [
      { key: 'messageTokens', label: '消息', color: 'var(--dsw-alias-brand-primary,#c96442)' },
      { key: 'toolsTokens', label: '工具', color: 'var(--dsw-alias-label-dimmed,#8a7f6e)' },
      { key: 'systemTokens', label: '系统提示词', color: 'var(--dsw-alias-border-l4,#c9bfae)' },
    ];
    const sum = b ? parts.reduce((s, p) => s + (b[p.key] || 0), 0) : 0;
    let bar = `<div class="dsh-bar"><i style="width:${meter.percent}%;background:${parts[0].color}"></i></div>`;
    let rows = '';
    if (sum > 0) {
      const scaled = parts.map((p) => ({ ...p, value: Math.round(used * (b[p.key] || 0) / sum) }));
      bar = `<div class="dsh-bar">${scaled.filter((p) => p.value > 0).map((p) => `<i style="width:${(p.value / win * 100).toFixed(3)}%;background:${p.color}"></i>`).join('')}</div>`;
      if (ctxOpen) rows = scaled.map((p) => `<div class="dsh-row"><span class="dsh-k"><span class="dsh-dot" style="background:${p.color}"></span>${esc(p.label)}</span><span class="dsh-v">约 ${fmtTokens(p.value)}</span></div>`).join('');
    }
    const label = compact === 'ask' ? '确定压缩' : compact === 'busy' ? '压缩中…' : compact || '压缩';
    const act = kit() ? `<button type="button" class="dsh-act" data-compact>${esc(label)}</button>` : '';
    return `<div class="dsh-sec"><div class="dsh-h"><span>上下文</span>${act}</div>
      <button type="button" class="dsh-ctx" data-ctx><div class="dsh-row"><span class="dsh-big">${meter.percent}%</span><span class="dsh-v">约 ${fmtTokens(used)} / ${fmtTokens(win)}</span></div>
      ${bar}</button>${rows}</div>`;
  }

  // Two clicks: compacting replaces the history the model sees.
  function compactClick() {
    clearTimeout(compactTimer);
    const settle = (text) => {
      compact = text;
      render();
      compactTimer = setTimeout(() => { compact = ''; render(); }, 4000);
    };
    if (compact === 'busy') return;
    if (compact !== 'ask') { settle('ask'); return; }
    compact = 'busy';
    render();
    kit().remote.commands.execute(sessionId(), '/compact', []).then((res) => {
      const out = res.ok && res.value && res.value.result;
      if (!out || out.kind === 'error') settle(/not idle|active compaction/.test(out?.text || '') ? '回复结束后再试' : '没有压缩成功');
      else settle(/No compactable/.test(out.text || '') ? '还不需要压缩' : '已压缩');
    }).catch(() => settle('没有压缩成功'));
  }

  // just its own name: a click goes there, so the way to it is not spelled out
  const lastName = (p) => String(p).split('/').filter(Boolean).pop() || '/';

  const linkRow = (k, v, attr) => `<button type="button" class="dsh-row" ${attr}><span class="dsh-k">${esc(k)}</span><span class="dsh-v">${v}</span></button>`;
  function envHtml(comp, info) {
    const ok = info && info.ok;
    const diff = changes && changes.ok && changes.files.length ? counts(changes.added, changes.deleted) : '无';
    return [
      ok ? linkRow('工作文件夹', esc(lastName(info.cwd)), 'data-folder') : '',
      ok && info.branch ? row('Git 分支', info.branch) + linkRow('更改', diff, 'data-view="changes"') : '',
      linkRow('权限', `${esc(comp.permission)} ›`, 'data-perm'),
    ].join('');
  }

  let panelEl = null;
  function ensurePanel() {
    if (panelEl) return panelEl;
    panelEl = document.createElement('div');
    panelEl.id = PANEL_ID;
    panelEl.setAttribute('aria-label', '信息面板');
    panelEl.addEventListener('click', onPanelClick);
    return panelEl;
  }

  const FILES_SHOWN = 5;
  const FILE_ICON = '<svg viewBox="0 0 16 16"><path d="M9.2 2H4.5A1.5 1.5 0 0 0 3 3.5v9A1.5 1.5 0 0 0 4.5 14h7a1.5 1.5 0 0 0 1.5-1.5V6.3z"/><path d="M9.2 2v4.3h4.3"/></svg>';
  const IMAGE_ICON = '<svg viewBox="0 0 16 16"><rect x="2" y="2.500" width="12" height="11" rx="2"/><circle cx="5.600" cy="6" r="1.100"/><path d="m3 12 3.500-3 2.200 1.800L11 8.500l3 2.700"/></svg>';
  const DONE_ICON = '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/><path d="m5.500 8.200 1.700 1.700 3.300-3.600"/></svg>';
  const JOB_ICON = '<svg viewBox="0 0 16 16"><path d="M3.5 4.5 7 8l-3.5 3.5M8.5 12h4"/></svg>';
  const AGENT_ICON = '<svg viewBox="0 0 16 16"><circle cx="8" cy="5" r="2.6"/><path d="M3 13.5c.6-2.6 2.6-3.9 5-3.9s4.4 1.3 5 3.9"/></svg>';
  let outputs = null;
  let outputsFor = '';
  let showAll = false;

  const escapeHtml = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const sessionId = () => document.querySelector('[class*="P3OORG_panel"]')?.getAttribute('data-sidebar-right-session') || '';

  function refreshOutputs() {
    const id = sessionId();
    if (id !== outputsFor) {
      outputsFor = id;
      outputs = null;
      showAll = false;
    }
    const api = window.dshDesktop && window.dshDesktop.sessionOutputs;
    if (!api || !id) return;
    api(id).then((res) => {
      if (id !== outputsFor) return;
      outputs = res && res.ok ? res : null;
      paintRunning();
      if ((mode === 'info' || mode === 'tasks' || mode === 'job') && nativeOpen()) render();
    }).catch(() => {});
  }

  const section = (title, body) => `<div class="dsh-sec"><div class="dsh-h">${title}</div>${body}</div>`;
  const STATUS = { running: '', stopping: '正在停止', completed: '已完成', failed: '失败', killed: '已停止', stopped: '已停止' };

  // ---- 后台任务: commands and sub-agents in one list ----
  // dsh's page services (see preload.js) give the live rows; without them the
  // session's log still says what ran.
  const kit = () => window.__dsKit;
  let watched = '';
  let unwatch = null;
  function watchJobs() {
    const id = sessionId();
    if (!kit() || id === watched) return;
    if (unwatch) unwatch();
    watched = id;
    unwatch = id ? kit().jobs.watchRows(id) : null;
    if (id) Promise.resolve(kit().sessions.refreshProjections(id)).catch(() => {});
  }

  function tasks() {
    const id = sessionId();
    const list = [];
    const live = (kit() && kit().jobs.state.getSnapshot().rows[id]) || [];
    const seen = new Set();
    const logged = new Map(((outputs && outputs.jobs) || []).map((j) => [j.id, j]));
    for (const j of live) {
      if (j.kind !== 'bash' && j.kind !== 'pwsh') continue; // sub-agents have their own rows
      seen.add(String(j.id));
      const log = logged.get(String(j.id));
      // an ordinary command shows only while it is taking a while
      const running = j.status === 'running' || j.status === 'stopping';
      if (!(log && log.background) && !(running && Date.now() - j.startedAt > 3000)
        && !(job && job.id === String(j.id))) continue;
      const bad = j.status === 'completed' && j.exitCode !== undefined && j.exitCode !== 0;
      list.push({ kind: 'job', id: String(j.id), label: j.label, title: log && log.title, status: bad ? 'failed' : j.status, since: j.startedAt, end: j.finishedAt, live: true });
    }
    for (const j of (outputs && outputs.jobs) || []) {
      if (seen.has(j.id) || !j.background) continue;
      // a command from before a restart cannot still be running
      list.push({ kind: 'job', id: j.id, label: j.label, title: j.title, status: j.status === 'running' && kit() ? 'stopped' : j.status });
    }
    const all = kit() && kit().sessions.list.getSnapshot();
    const catalog = (all && all.projectionsBySession[id]?.values?.subagentCatalog) || [];
    const known = new Set(catalog.map((a) => a.id));
    for (const a of catalog) {
      const sum = all.byId[a.id];
      const timing = sum?.projectionValues?.subagentTiming;
      list.push({ kind: 'agent', id: a.id, mode: a.mode, label: a.label || a.name, status: sum?.running ? 'running' : 'completed', since: timing?.active?.since ?? a.createdAt });
    }
    for (const a of (outputs && outputs.agents) || []) {
      if (!known.has(a.id)) list.push({ kind: 'agent', id: a.id, label: a.label, status: a.running ? 'running' : 'completed' });
    }
    return list;
  }
  const isLive = (t) => t.status === 'running' || t.status === 'stopping';

  function clock(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    if (s < 60) return `${s}秒`;
    const m = Math.floor(s / 60);
    return m < 60 ? `${m}分钟${String(s % 60).padStart(2, '0')}秒` : `${Math.floor(m / 60)}小时${m % 60}分钟`;
  }
  // times are filled in after rendering, so a ticking second never replaces a
  // row that is being clicked
  function tickClocks() {
    for (const el of ensurePanel().querySelectorAll('[data-since]')) {
      const text = clock(Date.now() - Number(el.getAttribute('data-since')));
      if (el.textContent !== text) el.textContent = text;
    }
  }
  // what the model called it, or the command without its leading cd
  const nameOf = (t) => t.title || t.label.replace(/^\s*cd\s+("[^"]*"|'[^']*'|\S+)\s*(&&|;)\s*/, '');
  function taskRow(t) {
    const state = t.status === 'running' && t.since
      ? `<span class="dsh-state" data-since="${t.since}"></span>`
      : `<span class="dsh-state${t.status === 'failed' ? ' dsh-bad' : ''}">${esc(t.status === 'running' ? '进行中' : STATUS[t.status] ?? t.status)}</span>`;
    const stop = t.kind === 'job' && t.live && t.status === 'running'
      ? `<button type="button" class="dsh-stop" data-stop="${esc(t.id)}" aria-label="停止"><i></i></button>` : '';
    return `<div class="dsh-line"><button type="button" class="dsh-item" data-task="${t.kind}:${esc(t.id)}">${t.kind === 'agent' ? AGENT_ICON : JOB_ICON}<span class="dsh-name">${esc(nameOf(t))}</span>${state}</button>${stop}</div>`;
  }
  const back = (title) => `<button type="button" class="dsh-back" data-back><svg viewBox="0 0 16 16"><path d="M10 3.500 5.500 8l4.500 4.500"/></svg>${title}</button>`;
  function openTask(key) {
    const t = tasks().find((x) => `${x.kind}:${x.id}` === key);
    if (!t) return;
    if (t.kind === 'job') { showJob(t.id); return; }
    // the sub-agent's own conversation, live, as a tab in this sidebar
    if (!kit()) return;
    const query = new URLSearchParams({ parent: sessionId(), mode: t.mode || 'continuable' });
    setMode('native');
    kit().sidebarRight.openResource(`dsh-resource://subagentchat/session/${encodeURIComponent(t.id)}?${query}`, { kind: 'subagentchat' });
  }

  // ---- one command: what it runs and what it prints, as it prints it ----
  let job = null; // { id, session, release, from }
  function closeJob() {
    if (!job) return;
    if (job.release) job.release();
    job = null;
  }
  function showJob(id) {
    const from = mode;
    setMode('job');
    const live = tasks().find((t) => t.kind === 'job' && t.id === id)?.live;
    job = { id, from: from === 'tasks' ? 'tasks' : 'info', release: live && kit() ? kit().jobs.observe(sessionId(), id) : null };
    sync();
  }
  function renderJob() {
    const panel = ensurePanel();
    const t = job && tasks().find((x) => x.kind === 'job' && x.id === job.id);
    if (!t) { setMode('info'); sync(); return; }
    const head = `${back('后台任务')}
      ${t.title ? `<div style="margin:0 0 10px">${esc(t.title)}</div>` : ''}<pre class="dsh-code dsh-cmd">${esc(t.label)}</pre>
      <div class="dsh-line" style="justify-content:space-between;min-height:28px;margin-bottom:6px">${isLive(t) && t.since ? `<span class="dsh-state">${t.status === 'stopping' ? '正在停止' : '已运行 <span data-since="' + t.since + '"></span>'}</span>` : `<span class="dsh-state${t.status === 'failed' ? ' dsh-bad' : ''}">${esc(STATUS[t.status] || t.status)}${t.since && t.end ? ` · ${clock(t.end - t.since)}` : ''}</span>`}${t.live && t.status === 'running' ? `<button type="button" class="dsh-stop" data-stop="${esc(t.id)}" aria-label="停止"><i></i></button>` : ''}</div>`;
    if (head !== lastHtml) {
      const old = panel.querySelector('.dsh-out');
      panel.innerHTML = head;
      panel.appendChild(old || Object.assign(document.createElement('pre'), { className: 'dsh-code dsh-out' }));
      lastHtml = head;
    }
    const out = panel.querySelector('.dsh-out');
    const view = kit() && kit().jobs.state.getSnapshot().observed[t.id];
    const text = view && view.text ? view.text.replace(/\x1b\[[0-9;?]*[ -/]*[@-~]/g, '')
      : !t.live ? '没有输出记录' : view && view.error ? '读取输出失败' : isLive(t) ? '还没有输出' : '没有输出';
    if (out.textContent !== text) {
      const atEnd = out.scrollTop + out.clientHeight > out.scrollHeight - 24;
      out.textContent = text;
      if (atEnd) out.scrollTop = out.scrollHeight;
    }
  }

  function paintRunning() {
    const els = document.querySelectorAll('[data-ds-entry="tasks"] .dsh-counts');
    if (!els.length) return;
    const n = tasks().filter(isLive).length;
    const text = n ? `${n} 个正在运行` : '';
    for (const el of els) if (el.textContent !== text) el.textContent = text;
  }

  function outputsHtml() {
    const files = (outputs && outputs.files) || [];
    let rows = (showAll ? files : files.slice(0, FILES_SHOWN)).map((f) =>
      `<button type="button" class="dsh-item" data-file="${escapeHtml(f.path)}">${/\.(png|jpe?g|gif|webp|svg|heic)$/i.test(f.name) ? IMAGE_ICON : FILE_ICON}<span class="dsh-name">${escapeHtml(f.name)}</span></button>`).join('');
    if (files.length > FILES_SHOWN) rows += `<button type="button" class="dsh-more">${showAll ? '收起' : `显示更多（${files.length - FILES_SHOWN}）`}</button>`;
    const list = tasks();
    const done = list.filter((t) => !isLive(t));
    const bad = done.filter((t) => t.status === 'failed').length;
    const taskRows = list.filter(isLive).map(taskRow).join('')
      + (done.length ? `<button type="button" class="dsh-item" data-view="tasks">${DONE_ICON}<span class="dsh-name">${done.length} 个已结束</span>${bad ? `<span class="dsh-state dsh-bad">${bad} 个失败</span>` : ''}</button>` : '');
    return (rows ? section('产出', rows) : '') + (taskRows ? section('后台任务', taskRows) : '');
  }

  function tasksHtml() {
    const list = tasks();
    const rows = list.filter(isLive).concat(list.filter((t) => !isLive(t))).map(taskRow).join('');
    return `<div class="dsh-sec">${back('后台任务')}${rows || '<div class="dsh-empty">暂无</div>'}</div>`;
  }

  // ---- 更改: what differs from the last commit ----
  let changes = null;
  let changesAt = 0;
  function refreshChanges() {
    const api = window.dshDesktop && window.dshDesktop.gitChanges;
    if (!api || !cwd || Date.now() - changesAt < 3000) return;
    changesAt = Date.now();
    const asked = cwd;
    api(asked).then((res) => {
      if (asked !== cwd) return;
      changes = res;
      if ((mode === 'changes' || mode === 'info') && nativeOpen()) render();
      paintCounts();
    }).catch(() => {});
  }
  const counts = (a, d) => `<span class="dsh-add">+${a.toLocaleString()}</span> <span class="dsh-del">−${d.toLocaleString()}</span>`;
  const withBack = (title, body) => `<div class="dsh-sec">${back(title)}${body}</div>`;
  function changesHtml() {
    if (!changes) return withBack('更改', '<div class="dsh-empty">读取中…</div>');
    if (!changes.ok) return withBack('更改', `<div class="dsh-empty">${escapeHtml(changes.error)}</div>`);
    // the file's own name, with its folder only where two share a name
    const names = changes.files.map((f) => lastName(f.name));
    const shown = (f) => (names.filter((n) => n === lastName(f.name)).length > 1 ? f.name.split('/').slice(-2).join('/') : lastName(f.name));
    const rows = changes.files.map((f) =>
      `<button type="button" class="dsh-item" data-change="${escapeHtml(f.name)}">${FILE_ICON}<span class="dsh-name">${escapeHtml(shown(f))}</span><span class="dsh-state">${f.binary ? '二进制' : counts(f.added, f.deleted)}</span></button>`).join('');
    return withBack(changes.files.length ? `更改 · ${changes.files.length} 个文件` : '更改', rows || '<div class="dsh-empty">暂无</div>');
  }
  function paintCounts() {
    const html = changes && changes.ok && changes.files.length ? counts(changes.added, changes.deleted) : '';
    for (const el of document.querySelectorAll('[data-ds-entry="changes"] .dsh-counts')) if (el.innerHTML !== html) el.innerHTML = html;
  }

  // dsh hangs its menu on the composer; put it under the row that was pressed
  function placeMenu(row) {
    const known = new Set(document.querySelectorAll('[role="menu"]'));
    const r = row.getBoundingClientRect();
    let tries = 0;
    document.body.setAttribute('data-ds-perm', '');
    (function look() {
      const menu = [...document.querySelectorAll('[role="menu"]')].find((m) => !known.has(m) || tries > 2);
      if (!menu && ++tries < 30) { requestAnimationFrame(look); return; }
      if (menu) {
        menu.setAttribute('data-ds-placed', '');
        const set = (k, v) => menu.style.setProperty(k, v, 'important');
        set('inset', 'auto');
        set('margin', '0');
        set('left', `${Math.round(Math.min(r.right + 8, window.innerWidth - 12) - menu.offsetWidth)}px`);
        set('top', `${Math.round(r.bottom + 4)}px`);
      }
      document.body.removeAttribute('data-ds-perm');
    })();
  }

  // the folder named above the file list opens too
  document.addEventListener('click', (e) => {
    const label = e.target.closest?.('[class*="P3OORG_panel"] [data-path-label]');
    const full = label && label.textContent.trim();
    if (full && full.startsWith('/')) window.dshDesktop.openDocument(full);
  });

  let permWasOpen = false;
  window.addEventListener('pointerdown', (e) => {
    permWasOpen = !!e.target.closest?.('[data-perm]') && !!document.querySelector('[role="menu"][data-ds-placed]');
  }, true);

  function onPanelClick(e) {
    if (e.target.closest('[data-perm]')) {
      // dsh's own access menu, opened the same way the + menu does it
      const trigger = document.querySelector('[data-slot="conversation.input.permission"] button');
      // the press has already shut an open menu; a second click only means that
      if (trigger && !permWasOpen) setTimeout(() => { trigger.click(); placeMenu(e.target.closest('[data-perm]')); }, 0);
      return;
    }
    if (e.target.closest('[data-folder]')) { window.dshDesktop.revealFolder(folderInfo.cwd); return; }
    if (e.target.closest('[data-ctx]')) { ctxOpen = !ctxOpen; render(); return; }
    if (e.target.closest('[data-compact]')) { compactClick(); return; }
    if (e.target.closest('[data-back]')) { setMode(job ? job.from : 'info'); sync(); return; }
    const stop = e.target.closest('[data-stop]');
    if (stop) { kit()?.jobs.kill(sessionId(), stop.getAttribute('data-stop')).then(sync, sync); return; }
    const task = e.target.closest('[data-task]');
    if (task) { openTask(task.getAttribute('data-task')); return; }
    const view = e.target.closest('[data-view]');
    if (view) { setMode(view.getAttribute('data-view')); sync(); return; }
    const change = e.target.closest('[data-change]');
    if (change) { window.dshDesktop.openDocument(`${changes.top}/${change.getAttribute('data-change')}`); return; }
    if (e.target.closest('.dsh-more')) {
      showAll = !showAll;
      render();
      return;
    }
    const file = e.target.closest('[data-file]');
    if (!file) return;
    const path = file.getAttribute('data-file');
    window.dshDesktop.openDocument(path);
  }

  function render() {
    const panel = ensurePanel();
    const meter = readMeter();
    const comp = composerText();
    window.__dshInfoDbg = { meter: !!meter };
    panel.toggleAttribute('data-job', mode === 'job');
    if (mode === 'job') { renderJob(); tickClocks(); return; }
    const html = mode === 'tasks' ? tasksHtml() : mode === 'changes' ? changesHtml() : `
      ${section('环境', envHtml(comp, folderInfo))}${contextSection(meter)}${outputsHtml()}`;
    if (html !== lastHtml) {
      panel.innerHTML = html;
      lastHtml = html;
    }
    tickClocks();
  }

  function refreshFolder(force) {
    const next = readCwd();
    if (next !== cwd) {
      cwd = next;
      folderInfo = null;
      folderAt = 0;
      changes = null;
      changesAt = 0;
      lastHtml = '';
    }
    const now = Date.now();
    if (!cwd || (!force && now - folderAt < FOLDER_REFRESH_MS)) return;
    folderAt = now;
    const req = ++folderReq;
    const asked = cwd;
    const ipc = window.dshDesktop && window.dshDesktop.panelInfo;
    if (!ipc) return;
    ipc(asked).then((res) => {
      if (req !== folderReq || asked !== cwd) return; // stale reply for an earlier folder
      folderInfo = res && res.ok ? res : null;
      sync();
    }).catch(() => {});
  }

  // The one sidebar has two faces: the list button shows this block in place
  // of the start page, dsh's own button shows 文件 / 终端 as before.
  let mode = 'native'; // or 'info' | 'side' | 'tasks'
  let ownClick = false;

  function setMode(next) {
    if (mode === 'job') closeJob();
    mode = next;
    if (next === 'native') delete document.body.dataset.dsView;
    else document.body.dataset.dsView = next;
    ensurePanel().remove();
    window.__dsSide?.element(sessionId()).remove();
    lastHtml = '';
  }

  // On the start page the view takes the guide's place; with a file or
  // terminal tab open there is no guide, so it lies over the tab's content.
  function mount() {
    const guide = document.querySelector('[class*="geFEbW_guide"]');
    const host = guide ? guide.parentElement : document.querySelector('[class*="P3OORG_panelBody"]');
    if (!host) return false;
    const view = mode === 'side' ? window.__dsSide?.element(sessionId()) : ensurePanel();
    if (!view) return false;
    view.toggleAttribute('data-ds-over', !guide);
    if (view.parentElement !== host) {
      for (const old of document.querySelectorAll('[data-ds-view-el]')) old.remove();
      view.setAttribute('data-ds-view-el', '');
      host.appendChild(view);
      if (mode !== 'side') {
        cwd = null;
        lastHtml = '';
      }
    }
    return true;
  }

  // picking a file or terminal tab goes back to it
  const onTabClick = (e) => {
    if (mode === 'native' || !e.target.closest?.('[class*="P3OORG_panel"] [role="tab"]')) return;
    setMode('native');
  };
  document.addEventListener('click', onTabClick, true);

  // The start page lists 更改 / 文件 / 终端 / 侧边对话 / 后台任务, with the
  // shortcuts of the reference app.
  const CHANGE_ENTRY = ['changes', '更改', '<rect x="2" y="2" width="12" height="12" rx="3"/><path d="M8 4.6v4M6 6.6h4M6 11h4"/>', ['⇧', '⌘', 'D']];
  const EXTRA = [
    ['side', '侧边对话', '<path d="M7.2 2.8a4.6 4.6 0 0 0-4 6.9l-.7 2.6 2.6-.7"/><path d="M10 6.2a3.9 3.9 0 1 1-1.9 7.3 3.9 3.9 0 0 1 1.9-7.3zM12 13.2l1.8.6-.5-1.8"/>', ['⌘', ';']],
    ['tasks', '后台任务', '<path d="M6 3.5 10.5 8 6 12.500 1.5 8z"/><path d="M10 3.500 14.5 8 10 12.500"/>', []],
  ];
  function entry([key, label, paths, keys, act], before) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('data-ds-entry', key);
    b.innerHTML = `<svg viewBox="0 0 16 16">${paths}</svg><span>${label}</span><span class="dsh-counts"></span><span class="dsh-keys">${keys.map((k) => `<kbd>${k}</kbd>`).join('')}</span>`;
    b.addEventListener('click', () => {
      if (before) before();
      if (act) act();
      else { setMode(key); sync(); }
    });
    return b;
  }
  const NATIVE_KEYS = { files: ['⇧', '⌘', 'F'], terminal: ['⌘', 'J'] };
  function addEntries() {
    const guide = document.querySelector('[class*="geFEbW_guide"]');
    if (!guide) return;
    for (const [name, keys] of Object.entries(NATIVE_KEYS)) {
      const kbds = guide.querySelectorAll(`[data-sidebar-right-guide-entry="${name}"] kbd`);
      if (!kbds.length || kbds[0].textContent === keys[0]) continue;
      const box = kbds[0].parentElement;
      const cls = kbds[0].className;
      box.replaceChildren(...keys.map((k) => Object.assign(document.createElement('kbd'), { className: cls, textContent: k })));
    }
    const first = guide.querySelector('[class*="geFEbW_entryCell"]');
    if (first && !guide.querySelector('#ds-guide-changes')) {
      const box = document.createElement('div');
      box.id = 'ds-guide-changes';
      box.className = 'ds-guide-box';
      box.appendChild(entry(CHANGE_ENTRY));
      guide.insertBefore(box, first);
    }
    if (!guide.querySelector('#ds-guide-extra')) {
      const box = document.createElement('div');
      box.id = 'ds-guide-extra';
      box.className = 'ds-guide-box';
      for (const spec of EXTRA) box.appendChild(entry(spec));
      guide.appendChild(box);
    }
    cwd = cwd || readCwd();
    refreshChanges();
    paintCounts();
    refreshOutputs();
    paintRunning();
  }

  // ⇧⌘D 更改, ⇧⌘F 文件, ⌘J 终端, ⌘; 侧边对话. 文件 and 终端 are dsh's own, so
  // the new keys are passed on as the ones it listens for.
  const FORWARD = {
    KeyF: { shift: true, init: { key: 'p', code: 'KeyP', altKey: true, metaKey: true } },
    KeyJ: { shift: false, init: { key: '`', code: 'Backquote', ctrlKey: true } },
  };
  const onShortcut = (e) => {
    if (!e.isTrusted || !e.metaKey || e.ctrlKey || e.repeat) return;
    // ⇧⌘F is 文件 here, so 分叉会话 moves to ⌥⌘F
    if (e.altKey) {
      if (e.code !== 'KeyF' || e.shiftKey) return;
      e.preventDefault();
      e.stopPropagation();
      (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'F', code: 'KeyF', shiftKey: true, metaKey: true, bubbles: true, cancelable: true }));
      return;
    }
    const own = e.shiftKey ? (e.code === 'KeyD' ? 'changes' : null) : (e.code === 'Semicolon' ? 'side' : null);
    const fwd = FORWARD[e.code] && FORWARD[e.code].shift === e.shiftKey ? FORWARD[e.code].init : null;
    if (!own && !fwd) return;
    e.preventDefault();
    e.stopPropagation();
    if (own) { show(own); return; }
    if (e.code === 'KeyJ' && toggleTerminal()) return;
    setMode('native');
    const target = document.activeElement || document.body;
    target.dispatchEvent(new KeyboardEvent('keydown', { ...fwd, bubbles: true, cancelable: true }));
  };
  document.addEventListener('keydown', onShortcut, true);

  // ⌘J goes to the terminal that is already there, and shuts it again. dsh's
  // own key opens one more each time; + in the tab row still does that.
  function toggleTerminal() {
    const bar = kit() && kit().sidebarRight;
    const terms = bar ? bar.tabsIn(sessionId()).filter((t) => t.kind === 'terminal') : [];
    if (!terms.length) return false;
    const active = document.querySelector('[class*="P3OORG_panel"] [role="tab"][aria-selected="true"]')?.getAttribute('data-dockkit-tab');
    const onTerm = terms.some((t) => t.id === active);
    if (nativeOpen() && mode === 'native' && onTerm) { clickNative(NATIVE_CLOSE_SEL); setTimeout(sync, 60); return true; }
    setMode('native');
    if (!nativeOpen()) clickNative(NATIVE_OPEN_SEL);
    if (!onTerm) bar.focus(terms[terms.length - 1].id);
    setTimeout(sync, 60);
    return true;
  }

  function show(next) {
    setMode(next);
    if (!nativeOpen()) clickNative(NATIVE_OPEN_SEL);
    setTimeout(sync, 80);
  }

  // Keeps the button's state and the content in step with the sidebar.
  function sync() {
    hookFiles();
    closeOldPreviews();
    revealTab();
    const open = nativeOpen();
    const b = document.getElementById(BTN_ID);
    if (b) b.toggleAttribute('data-ds-open', open && mode !== 'native' && mode !== 'side');
    if (!open) return;
    watchJobs();
    addEntries();
    if (mode === 'native' || !mount() || mode === 'side') return;
    try { refreshFolder(false); refreshOutputs(); if (mode === 'changes' || folderInfo?.branch) refreshChanges(); render(); } catch (e) { console.warn('[dsh-info-panel]', e && e.stack || e); }
  }

  // Files open in the reader's own apps, whoever asks for them: every way of
  // opening one in this narrow panel goes through placeResource.
  const FILE_ADDRESS = /^dsh-resource:\/\/file\/session\/[^/]+\/(.+)$/;
  function hookFiles() {
    const bar = kit() && kit().sidebarRight;
    const proto = bar && Object.getPrototypeOf(bar);
    if (!proto || proto.__dsFiles || typeof proto.placeResource !== 'function') return;
    proto.__dsFiles = true;
    const place = proto.placeResource;
    proto.placeResource = function (session, actions, address, options) {
      const native = () => place.call(this, session, actions, address, options);
      const m = FILE_ADDRESS.exec(address);
      if (!m) return native();
      let file = m[1].split('/').map(decodeURIComponent).join('/');
      if (!file.startsWith('/')) file = `${folderInfo?.cwd || readCwd() || ''}/${file}`;
      window.dshDesktop.openDocument(file).then((ok) => { if (!ok) native(); }, native);
    };
  }

  // the open tab stays whole in the row when there are many
  let shownTab = '';
  function revealTab() {
    const tab = document.querySelector('[class*="P3OORG_panel"] [role="tab"][aria-selected="true"]');
    const strip = tab && tab.closest('[class*="RifKSG_stripTabs"]');
    const key = strip ? `${tab.getAttribute('data-dockkit-tab')}:${strip.textContent}:${strip.parentElement.clientWidth}` : '';
    if (key === shownTab) return;
    shownTab = key;
    if (!strip) return;
    // no room for every name: the others keep their icon only
    strip.removeAttribute('data-ds-tight');
    if (strip.scrollWidth > strip.clientWidth + 1) strip.setAttribute('data-ds-tight', '');
    strip.scrollLeft += Math.max(0, tab.getBoundingClientRect().right - strip.getBoundingClientRect().right);
  }

  // previews left open by an earlier version of the app
  const checked = new Set();
  function closeOldPreviews() {
    const id = sessionId();
    if (!id || !kit() || checked.has(id)) return;
    checked.add(id);
    for (const tab of kit().sidebarRight.tabsIn(id)) {
      if (FILE_ADDRESS.test(tab.contentId || '')) kit().sidebarRight.closeIn(id, tab.id);
    }
  }

  // ---- + in the tab row: the same list as the start page, as a menu ----
  let addMenu = null;
  function closeAddMenu() {
    if (addMenu) addMenu.remove();
    addMenu = null;
  }
  function openAddMenu(button) {
    closeAddMenu();
    addMenu = document.createElement('div');
    addMenu.id = 'ds-add-menu';
    addMenu.className = 'ds-guide-box';
    const nativeTab = (kind) => () => { setMode('native'); kit().sidebarRight.openTab(kind); };
    const list = [CHANGE_ENTRY,
      ['files', '文件', '<path d="M2 4.500A1.500 1.500 0 0 1 3.500 3h2.600l1.600 1.800h4.800A1.500 1.500 0 0 1 14 6.300v5.200a1.500 1.500 0 0 1-1.500 1.500h-9A1.500 1.500 0 0 1 2 11.500z"/>', NATIVE_KEYS.files, nativeTab('files')],
      ['terminal', '终端', '<path d="M3 4.500 6.500 8 3 11.500M8.500 11.500H13"/>', NATIVE_KEYS.terminal, nativeTab('terminal')],
      null, ...EXTRA];
    for (const spec of list) addMenu.appendChild(spec ? entry(spec, closeAddMenu) : document.createElement('hr'));
    document.body.appendChild(addMenu);
    const r = button.getBoundingClientRect();
    addMenu.style.top = `${r.bottom + 6}px`;
    addMenu.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - addMenu.offsetWidth - 12))}px`;
    refreshChanges();
    paintCounts();
    paintRunning();
  }
  const onAddClick = (e) => {
    const add = e.target.closest?.('[data-dockkit-add-tab]');
    if (add && kit()) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (addMenu) closeAddMenu();
      else openAddMenu(add);
    } else if (addMenu && !addMenu.contains(e.target)) closeAddMenu();
  };
  const onAddKey = (e) => { if (e.key === 'Escape' && addMenu) { closeAddMenu(); e.stopPropagation(); } };
  window.addEventListener('click', onAddClick, true);
  window.addEventListener('keydown', onAddKey, true);
  window.addEventListener('resize', closeAddMenu);

  function clickNative(sel) {
    const nodes = [...document.querySelectorAll(sel)];
    // the close button stays in the page off screen
    const native = nodes.find((n) => {
      const r = n.getBoundingClientRect();
      return r.width > 0 && r.x < window.innerWidth - 1;
    }) || nodes[0];
    if (!native) return;
    ownClick = true;
    try { native.click(); } finally { ownClick = false; }
  }

  function toggle() {
    const open = nativeOpen();
    if (open && mode === 'info') {
      clickNative(NATIVE_CLOSE_SEL);
    } else {
      setMode('info');
      if (!open) clickNative(NATIVE_OPEN_SEL);
    }
    setTimeout(sync, 60);
  }

  // dsh's own button (or its shortcut's click) goes back to the normal view.
  // While the info view is up, it switches views rather than closing.
  const onNativeClick = (e) => {
    if (ownClick || !e.target.closest) return;
    if (!e.target.closest(`${NATIVE_OPEN_SEL},${NATIVE_CLOSE_SEL}`)) return;
    const switching = mode === 'info' && nativeOpen();
    setMode('native');
    if (switching) {
      e.preventDefault();
      e.stopPropagation();
    }
    setTimeout(sync, 60);
  };
  document.addEventListener('click', onNativeClick, true);

  const LIST_ICON = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" aria-hidden="true" style="width:16px;height:16px"><rect x="1.6" y="1.6" width="12.8" height="12.8" rx="3"/><circle cx="5.1" cy="6.2" r=".85" fill="currentColor" stroke="none"/><circle cx="5.1" cy="9.8" r=".85" fill="currentColor" stroke="none"/><line x1="7.6" y1="6.2" x2="11.2" y2="6.2"/><line x1="7.6" y1="9.8" x2="11.2" y2="9.8"/></svg>`;

  function ensureButton() {
    const native = document.querySelector(NATIVE_OPEN_SEL) || document.querySelector(NATIVE_CLOSE_SEL);
    if (!native || !native.parentElement) return;
    let btn = document.getElementById(BTN_ID);
    if (btn && btn.parentElement === native.parentElement) return;
    if (btn) btn.remove();
    btn = document.createElement('button');
    btn.id = BTN_ID;
    btn.type = 'button';
    btn.className = native.className;
    btn.setAttribute('aria-label', '信息面板');
    btn.innerHTML = LIST_ICON;
    btn.addEventListener('click', (e) => { e.preventDefault(); toggle(); });
    native.parentElement.insertBefore(btn, native);
  }

  function scheduleEnsure() {
    if (obsTimer) return;
    obsTimer = setTimeout(() => {
      obsTimer = null;
      try { ensureButton(); hookFiles(); closeOldPreviews(); revealTab(); } catch (_) {}
    }, 120);
  }

  ensureStyle();
  ensurePanel();
  ensureButton();
  const observer = new MutationObserver(scheduleEnsure);
  observer.observe(document.body, { childList: true, subtree: true });

  timer = setInterval(sync, TICK_MS);

  window.__dshInfoPanel = {
    show,
    destroy() {
      closeJob();
      if (unwatch) unwatch();
      clearInterval(timer);
      document.removeEventListener('click', onNativeClick, true);
      window.removeEventListener('click', onAddClick, true);
      window.removeEventListener('keydown', onAddKey, true);
      closeAddMenu();
      document.removeEventListener('keydown', onShortcut, true);
      document.removeEventListener('click', onTabClick, true);
      setMode('native');
      observer.disconnect();
      const b = document.getElementById(BTN_ID);
      if (b) b.remove();
      const p = document.getElementById(PANEL_ID);
      if (p) p.remove();
      const s = document.getElementById(STYLE_ID);
      if (s) s.remove();
    },
  };
})();
