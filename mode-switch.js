(function () {
  // 聊天 / Agent switch in the title strip: two small icon buttons in one fixed
  // place, clear of the traffic lights whatever the sidebar or zoom does. main.js shows or
  // hides the DeepSeek web view below it (chat-mode.js).
  if (window.__dsModeSwitch || !window.dshDesktop || !window.dshDesktop.setMode) return;
  if (navigator.platform.indexOf('Mac') !== 0) return;
  window.__dsModeSwitch = true;

  // Overrides the look theme.css gives #ds-mode-switch (that file stays as is).
  var style = document.createElement('style');
  style.id = 'ds-mode-switch-override';
  style.textContent =
    '#ds-mode-switch {'
    + ' left: 208px !important; right: auto !important; top: 5px !important; padding: 2px !important; gap: 2px !important;'
    + ' border-radius: 9px !important; -webkit-app-region: no-drag;'
    + ' }'
    + ' #ds-mode-switch button {'
    + ' width: 28px !important; height: 24px !important; padding: 0 !important; margin: 0 !important;'
    + ' border-radius: 7px !important; display: flex; align-items: center; justify-content: center;'
    + ' color: var(--dsw-alias-label-secondary, #6e675c) !important; font-size: 0 !important; line-height: 0 !important;'
    + ' }'
    + ' #ds-mode-switch button svg {'
    + ' width: 16px; height: 16px; display: block; fill: none; stroke: currentColor;'
    + ' stroke-width: 1.25; stroke-linecap: round; stroke-linejoin: round;'
    + ' }'
    + ' #ds-mode-switch button[aria-pressed="true"] {'
    + ' color: var(--dsw-alias-label-primary, #282420) !important;'
    + ' }';
  document.head.appendChild(style);

  // Speech bubble for 聊天, a prompt chevron for Agent.
  var ICONS = {
    chat: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 4.2a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H7l-3 2.3V11.2h-.5a2 2 0 0 1-2-2z"/></svg>',
    agent: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 5l3 3-3 3"/><path d="M8 12.5h4.5"/></svg>',
  };
  var LABELS = { chat: '聊天', agent: 'Agent' };

  var box = document.createElement('div');
  box.id = 'ds-mode-switch';
  ['chat', 'agent'].forEach(function (mode) {
    var b = document.createElement('button');
    b.type = 'button';
    b.dataset.mode = mode;
    b.setAttribute('aria-label', LABELS[mode]);
    b.innerHTML = ICONS[mode];
    b.setAttribute('aria-pressed', String(mode === 'agent'));
    b.addEventListener('click', function () {
      window.dshDesktop.setMode(mode).then(function (ok) {
        if (!ok) return;
        box.querySelectorAll('button').forEach(function (other) {
          other.setAttribute('aria-pressed', String(other === b));
        });
      });
    });
    box.appendChild(b);
  });
  document.body.appendChild(box);

  // Name and avatar of the chat account, for the Agent sidebar's bottom row
  // (label-tweaks.js draws it). Kept so it shows before 聊天 is opened again.
  window.__dsSetProfile = function (profile) {
    try {
      localStorage.setItem('ds-chat-profile', JSON.stringify(profile));
    } catch (e) {
      return;
    }
    document.body.setAttribute('data-ds-profile', String(Date.now()));
  };
})();
