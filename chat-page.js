(function () {
  // Runs inside chat.deepseek.com (chat-mode.js). Marks the sidebar, its
  // collapsed state, the account row and the new-chat button so chat-theme.css
  // can style them; keeps the account name and avatar for the Agent sidebar;
  // and turns native title tooltips into aria-labels.
  if (window.__dsChatPage) return;
  window.__dsChatPage = true;

  // The sidebar has build-hashed class names; find it from its 开启新对话
  // button: the outermost ancestor that is still a narrow, full-height column.
  function findSidebar() {
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    var node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue.trim() !== '开启新对话') continue;
      var found = null;
      for (var el = node.parentElement; el && el !== document.body; el = el.parentElement) {
        var r = el.getBoundingClientRect();
        if (r.width > 340) break;
        if (r.width > 180 && r.height > window.innerHeight * 0.9) found = el;
      }
      if (found) return found;
    }
    return null;
  }

  // A page that opens already folded has no such label; its icons sit directly
  // in the (then zero-width) sidebar.
  function findFoldedSidebar() {
    markRail();
    var rail = document.querySelector('[data-ds-rail]');
    var side = rail && rail.parentElement;
    return side && side.getBoundingClientRect().width <= 120 ? side : null;
  }

  // The 开启新对话 control itself: the pill-shaped box around the label.
  function findNewChat() {
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    var node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue.trim() !== '开启新对话') continue;
      for (var el = node.parentElement, i = 0; el && i < 4; el = el.parentElement, i++) {
        if (parseFloat(getComputedStyle(el).borderTopLeftRadius) >= 20) return el;
      }
    }
    return null;
  }

  // The composer's parts, and both switches on by default. Each switch element
  // is turned on once, so turning one off afterwards sticks.
  var switched = new WeakSet();
  function markComposer() {
    var field = document.querySelector('textarea');
    field = field && field.parentElement;
    var toggles = document.querySelectorAll('.ds-toggle-button');
    if (!field || !toggles.length) return;
    var row = field.parentElement;
    var card = row.parentElement;
    var tools = row.children[1];
    var group = toggles[0].parentElement;
    if (!tools || group.parentElement !== tools) return;
    field.setAttribute('data-ds-composer-field', '');
    row.setAttribute('data-ds-composer-row', '');
    card.setAttribute('data-ds-composer', '');
    tools.setAttribute('data-ds-tools', '');
    group.setAttribute('data-ds-toggles', '');
    var sendbox = tools.children[1];
    if (sendbox) {
      sendbox.setAttribute('data-ds-sendbox', '');
      var attach = sendbox.querySelector(':scope > [role="button"]');
      if (attach) attach.setAttribute('data-ds-attach', '');
    }
    for (var i = 0; i < toggles.length; i++) {
      var t = toggles[i];
      var label = t.textContent.trim();
      if (switched.has(t) || (label !== '深度思考' && label !== '智能搜索')) continue;
      switched.add(t);
      if (t.getAttribute('aria-pressed') === 'false') t.click();
    }
  }

  // The + opens a menu: upload, and the two switches with a check mark. The
  // site's own controls stay in the page and do the work.
  var ICON = {
    '上传文件': '<path d="M8 10.5V3M4.8 6 8 2.8 11.2 6M3 13.2h10"/>',
    '深度思考': '<circle cx="8" cy="8" r="1.2"/><ellipse cx="8" cy="8" rx="6.2" ry="2.6" transform="rotate(45 8 8)"/><ellipse cx="8" cy="8" rx="6.2" ry="2.6" transform="rotate(-45 8 8)"/>',
    '智能搜索': '<circle cx="8" cy="8" r="5.8"/><ellipse cx="8" cy="8" rx="2.6" ry="5.8"/><path d="M2.2 8h11.6"/>',
  };
  function svg(paths) {
    var ns = 'http://www.w3.org/2000/svg';
    var el = document.createElementNS(ns, 'svg');
    el.setAttribute('viewBox', '0 0 16 16');
    var doc = new DOMParser().parseFromString('<svg xmlns="' + ns + '">' + paths + '</svg>', 'image/svg+xml');
    while (doc.documentElement.firstChild) el.appendChild(document.importNode(doc.documentElement.firstChild, true)), doc.documentElement.firstChild.remove();
    return el;
  }
  var menu = null;
  function closeMenu() {
    if (menu) menu.remove();
    menu = null;
  }
  function placeMenu() {
    document.body.appendChild(menu);
    var card = document.querySelector('[data-ds-composer]') || document.body;
    var r = card.getBoundingClientRect();
    var above = r.top - menu.offsetHeight - 10;
    menu.style.left = Math.max(8, r.left) + 'px';
    menu.style.top = (above > 8 ? above : r.bottom + 10) + 'px';
  }
  function pickFile() {
    var input = document.querySelector('[data-ds-sendbox] input[type="file"]');
    if (input) input.click();
  }
  function addItem(label, checked, action) {
    var item = document.createElement('button');
    item.type = 'button';
    item.className = 'ds-plus-item';
    item.setAttribute('role', checked === null ? 'menuitem' : 'menuitemcheckbox');
    if (checked !== null) item.setAttribute('aria-checked', String(checked));
    item.appendChild(svg(ICON[label]));
    var text = document.createElement('span');
    text.textContent = label;
    item.appendChild(text);
    item.addEventListener('click', function () { closeMenu(); action(); });
    menu.appendChild(item);
  }
  function openMenu() {
    menu = document.createElement('div');
    menu.id = 'ds-plus-menu';
    menu.setAttribute('role', 'menu');
    addItem('上传文件', null, pickFile);
    var toggles = document.querySelectorAll('[data-ds-toggles] .ds-toggle-button');
    Array.prototype.forEach.call(toggles, function (t) {
      var label = t.textContent.trim();
      if (ICON[label]) addItem(label, t.getAttribute('aria-pressed') === 'true', function () { t.click(); });
    });
    placeMenu();
  }

  // "@" followed by Enter opens the file picker straight away and takes the @
  // back out. Only an @ at the start or after a space, so addresses are safe.
  window.addEventListener('keydown', function (e) {
    var field = e.target;
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing || !field || field.tagName !== 'TEXTAREA') return;
    var at = field.selectionStart - 1;
    if (at < 0 || !/(^|\s)@$/.test(field.value.slice(0, field.selectionStart))) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    var next = field.value.slice(0, at) + field.value.slice(at + 1);
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(field, next);
    field.setSelectionRange(at, at);
    field.dispatchEvent(new Event('input', { bubbles: true }));
    closeMenu();
    // The file window holds the whole app while it slides in. Let the emptied
    // box reach the screen first, or the @ sits there frozen until then.
    var opened = false;
    var open = function () { if (!opened) { opened = true; pickFile(); } };
    requestAnimationFrame(function () { requestAnimationFrame(open); });
    setTimeout(open, 60);
  }, true);
  document.addEventListener('click', function (e) {
    if (menu && menu.contains(e.target)) return;
    var attach = e.target.closest && e.target.closest('[data-ds-attach]');
    if (!attach) return closeMenu();
    e.preventDefault();
    e.stopPropagation();
    if (menu) closeMenu();
    else openMenu();
  }, true);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeMenu();
  }, true);

  // Esc while renaming a chat: put the old title back and leave the field.
  var titleBefore = '';
  var RENAME = '[data-ds-side] .ds-input input';
  document.addEventListener('focusin', function (e) {
    if (e.target.matches && e.target.matches(RENAME)) titleBefore = e.target.value;
  }, true);
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || e.isComposing || !e.target.matches || !e.target.matches(RENAME)) return;
    e.preventDefault();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e.target, titleBefore);
    e.target.dispatchEvent(new Event('input', { bubbles: true }));
    var field = e.target;
    setTimeout(function () { field.blur(); }, 0);
  }, true);

  // Collapsed, the site puts its logo and three icons in a row at the top left.
  // Mark the row and its pill so chat-theme.css can stack them.
  // Says whether the folded pill is on screen, so the conversation can keep
  // clear of it (narrow windows hide it altogether).
  function markFolded() {
    var pill = document.querySelector('[data-ds-pill]');
    var r = pill && pill.getBoundingClientRect();
    var on = !!r && r.width > 0 && r.right > 0 && r.left < 120;
    if (document.body.hasAttribute('data-ds-folded') !== on) document.body.toggleAttribute('data-ds-folded', on);
  }
  setInterval(markFolded, 300);

  // Called when macOS changes: the same switch the site makes itself, unless its
  // own setting is always light or always dark.
  window.__dsSystemTheme = function (dark) {
    var own = '';
    try { own = JSON.parse(localStorage.getItem('__appKit_@deepseek/chat_themePreference')).value; } catch (e) { /* never set */ }
    if (own === 'light' || own === 'dark') return;
    document.body.classList.toggle('dark', dark);
    document.body.classList.toggle('light', !dark);
    if (dark) document.body.setAttribute('data-ds-dark-theme', 'dark');
    else document.body.removeAttribute('data-ds-dark-theme');
  };

  function markRail() {
    var buttons = document.querySelectorAll('.ds-button--icon');
    for (var i = 0; i < buttons.length; i++) {
      var pill = buttons[i].parentElement;
      var box = pill && pill.parentElement;
      if (!box || getComputedStyle(box).position !== 'fixed') continue;
      var r = buttons[i].getBoundingClientRect();
      if (r.left > 220 || r.top > 120) continue;
      box.setAttribute('data-ds-rail', '');
      pill.setAttribute('data-ds-pill', '');
    }
  }

  // The site's account menu is only used as a way to its items: it is opened
  // unseen and the wanted one pressed.
  function accountAction(label, row) {
    if (!row) return;
    document.body.setAttribute('data-ds-jump', '');
    // press the innermost part, so the click bubbles past wherever the site listens
    (row.querySelector('[data-ds-acc-nick]') || row.querySelector('img') || row).click();
    var tries = 0;
    (function press() {
      var items = document.querySelectorAll('.ds-dropdown-menu-option__label');
      for (var i = 0; i < items.length; i++) {
        if (items[i].textContent.trim() !== label) continue;
        items[i].parentElement.click();
        setTimeout(function () { document.body.removeAttribute('data-ds-jump'); }, 300);
        return;
      }
      if (++tries < 40) return setTimeout(press, 25);
      document.body.removeAttribute('data-ds-jump');
    })();
  }
  var jumping = false;
  var accountRow = null;
  window.addEventListener('click', function (e) {
    if (jumping || !accountRow || !accountRow.contains(e.target)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    jumping = true;
    accountAction('系统设置', accountRow);
    jumping = false;
  }, true);
  function addLogout() {
    var modal = document.querySelector('.ds-modal-content');
    if (!modal || modal.querySelector('[data-ds-logout]')) return;
    var all = modal.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) {
      if (all[i].children.length || all[i].textContent.trim() !== '登出所有设备') continue;
      var row = all[i];
      while (row.parentElement && row.parentElement !== modal && row.textContent.trim().length <= '登出所有设备登出'.length) row = row.parentElement;
      // the last step went one level past the row itself
      var mine = all[i];
      while (mine.parentElement !== row && mine.parentElement) mine = mine.parentElement;
      var copy = mine.cloneNode(true);
      copy.setAttribute('data-ds-logout', '');
      var texts = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
      var node;
      while ((node = texts.nextNode())) {
        node.nodeValue = node.nodeValue.replace('登出所有设备', '退出登录').replace(/^登出$/, '退出');
      }
      copy.addEventListener('click', function (e) {
        if (!e.target.closest('[role="button"], button')) return;
        jumping = true;
        accountAction('退出登录', accountRow);
        jumping = false;
      });
      row.insertBefore(copy, mine);
      return;
    }
  }

  // The bottom row of the sidebar is the account: avatar and nickname.
  function findAccount(side) {
    var bottom = side.getBoundingClientRect().bottom;
    var imgs = side.querySelectorAll('img');
    for (var i = imgs.length - 1; i >= 0; i--) {
      var r = imgs[i].getBoundingClientRect();
      if (!r.width || r.width > 48 || bottom - r.bottom > 40) continue;
      var row = imgs[i].parentElement;
      while (row && row !== side && !row.textContent.trim()) row = row.parentElement;
      var name = row && row !== side ? row.textContent.trim() : '';
      if (name && name.length <= 60) return { img: imgs[i], row: row, name: name };
    }
    return null;
  }

  // "tom “…” last" is shown as "Tom".
  function shortName(full) {
    var first = full.split(/[\s“"(（]+/)[0] || full;
    return first.charAt(0).toUpperCase() + first.slice(1, 12);
  }

  // Shows only the avatar and the short nickname in the account row: every
  // other child (the long account name, the ··· menu button) gets
  // data-ds-acc-hide, and chat-theme.css hides it.
  function tidyAccount(acc) {
    var row = acc.row;
    var old = row.querySelectorAll('[data-ds-acc-hide], [data-ds-acc-nick]');
    for (var k = 0; k < old.length; k++) {
      old[k].removeAttribute('data-ds-acc-hide');
      old[k].removeAttribute('data-ds-acc-nick');
    }
    var keep = [];
    var nick = '';
    function keepChain(el) {
      for (var e = el; e && e !== row; e = e.parentElement) keep.push(e);
    }
    keepChain(acc.img);
    var leaves = row.querySelectorAll('*');
    for (var i = 0; i < leaves.length; i++) {
      var t = leaves[i].children.length === 0 ? leaves[i].textContent.trim() : '';
      if (!t || leaves[i].tagName === 'IMG' || /^[·•.…\s]+$/.test(t)) continue;
      t = shortName(t);
      leaves[i].setAttribute('data-ds-acc-nick', t);
      keepChain(leaves[i]);
      nick = t;
      break;
    }
    function hideSiblings(node) {
      var kids = node.children;
      for (var j = 0; j < kids.length; j++) {
        var c = kids[j];
        if (c === acc.img) continue;
        if (keep.indexOf(c) !== -1) hideSiblings(c);
        else c.setAttribute('data-ds-acc-hide', '');
      }
    }
    hideSiblings(row);
    return nick;
  }

  // A collapsed sidebar is a thin strip: chat-theme.css drops the card look.
  var observed = null;
  var resizeObs = typeof ResizeObserver === 'function' ? new ResizeObserver(function () {
    if (observed) syncCollapsed(observed);
  }) : null;
  function syncCollapsed(side) {
    if (side.getBoundingClientRect().width <= 120) side.setAttribute('data-ds-collapsed', '');
    else side.removeAttribute('data-ds-collapsed');
  }

  // Native title tooltips become aria-labels (no bubbles on hover).
  function stripTooltips() {
    var titled = document.querySelectorAll('[title]');
    for (var i = 0; i < titled.length; i++) {
      var el = titled[i];
      if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.getAttribute('title'));
      el.removeAttribute('title');
    }
    var svgTitles = document.querySelectorAll('svg > title');
    for (var j = 0; j < svgTitles.length; j++) svgTitles[j].remove();
  }

  // The same three icons as the Agent sidebar (icons.js).
  var AGENT_ICONS = {
    // all on icons.js's 24px grid, so they come out the size they have there
    panel: ['M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M9 3v18'],
    chat: ['M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7', 'M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z'],
    search: ['M19 11a8 8 0 1 1-16 0a8 8 0 1 1 16 0z', 'm21 21-4.3-4.3'],
  };
  function drawIcon(host, name) {
    var svg = host && host.querySelector('svg');
    if (!svg || svg.getAttribute('data-ds-own') === name) return;
    var icon = AGENT_ICONS[name];
    svg.setAttribute('data-ds-own', name);
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('fill', 'none');
    svg.innerHTML = icon.map(function (d) {
      return '<path stroke="currentColor" stroke-width="1.5" d="' + d + '"></path>';
    }).join('');
  }
  function matchAgent() {
    drawIcon(document.querySelector('[data-ds-newchat]'), 'chat');
    var logo = document.querySelector('svg[width="143"]');
    var head = logo && logo.parentElement.parentElement.querySelectorAll('.ds-button--icon');
    if (head && head.length === 2) {
      drawIcon(head[0], 'search');
      drawIcon(head[1], 'panel');
    }
    var pill = document.querySelector('[data-ds-pill]');
    var buttons = pill ? pill.querySelectorAll('.ds-button--icon') : [];
    if (buttons.length === 3) {
      drawIcon(buttons[1], 'search');
      drawIcon(buttons[2], 'chat');
    }
  }

  // Replaces the account name the site shows; the Agent sidebar reads it.
  var queued = false;
  function apply() {
    queued = false;
    var side = document.querySelector('[data-ds-side]') || findSidebar() || findFoldedSidebar();
    if (side) {
      if (!side.hasAttribute('data-ds-side')) side.setAttribute('data-ds-side', '1');
      if (side !== observed) {
        if (observed && resizeObs) resizeObs.unobserve(observed);
        observed = side;
        if (resizeObs) resizeObs.observe(side);
      }
      syncCollapsed(side);
      var acc = findAccount(side);
      if (acc) {
        accountRow = acc.row;
        acc.row.setAttribute('data-ds-acc-row', '');
        var nick = tidyAccount(acc);
        var own = window.__dsOwnProfile;
        if (own) {
          if (acc.img.getAttribute('src') !== own.avatar) acc.img.src = own.avatar;
          var label = acc.row.querySelector('[data-ds-acc-nick]');
          if (label) label.setAttribute('data-ds-acc-nick', own.name);
        }
        window.__dsProfile = own || { name: nick || shortName(acc.name), avatar: acc.img.src };
      }
    }
    var newChat = findNewChat();
    if (newChat) newChat.setAttribute('data-ds-newchat', '');
    markRail();
    matchAgent();
    addLogout();
    markComposer();
    stripTooltips();
  }

  var railUntil = 0;
  function followRail() {
    markRail();
    matchAgent();
    if (Date.now() < railUntil) requestAnimationFrame(followRail);
  }
  window.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('.ds-button--icon')) return;
    railUntil = Date.now() + 900;
    requestAnimationFrame(followRail);
  }, true);
  new MutationObserver(function () {
    markRail();
    if (queued) return;
    queued = true;
    setTimeout(apply, 200);
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['title'] });
  apply();
})();
