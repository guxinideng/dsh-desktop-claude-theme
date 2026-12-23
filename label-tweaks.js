(function () {
  // "DeepSeek-V4.1-Flash" reads as "V4.1 Flash" in the trigger button.
  // Text-node edits only, so React keeps owning the elements.
  // Trigger only: the menu keeps the full name ("DeepSeek-V4.1-Flash").
  function shortenModelLabel() {
    document
      .querySelectorAll(
        'button[aria-label*="选择模型"] [class*="triggerLabel"], button[aria-label*="选择模型"] [class*="_badgedNameText"]'
      )
      .forEach(function (el) {
        var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        var node;
        while ((node = walker.nextNode())) {
          if (node.nodeValue.indexOf('DeepSeek-') !== 0) continue;
          node.nodeValue = node.nodeValue.slice('DeepSeek-'.length).replace(/-(?=[A-Z])/g, ' ');
        }
      });
  }

  // Run status: the 0.1 line ("Deep diving..." with the time in front once
  // it passes 15s) next to the 0.3 whale tail. dsh's label stays in the DOM,
  // hidden by theme.css, and is read for the elapsed time.
  function classicRunStatus() {
    document.querySelectorAll('[data-chat-running] [class*="_runningContent"]').forEach(function (box) {
      var source = box.querySelector(':scope > [class*="_runningText"]');
      if (!source) return;
      var line = box.querySelector(':scope > .ds-diving');
      if (!line) {
        line = document.createElement('span');
        line.className = 'ds-diving';
        line.setAttribute('aria-hidden', 'true');
        var clock = document.createElement('span');
        clock.className = 'ds-diving-clock';
        // Order: whale tail, "Deep diving...", then the elapsed time.
        line.appendChild(document.createTextNode('Deep diving...'));
        line.appendChild(clock);
        box.appendChild(line);
      }
      var m = /用时\s*(.+?)\s*···/.exec(source.textContent || '');
      var long = m && (/[分时]/.test(m[1]) || parseInt(m[1], 10) >= 15);
      var text = long ? m[1] : '';
      var el = line.querySelector(':scope > .ds-diving-clock');
      if (el && line.lastChild !== el) line.appendChild(el);
      if (el.textContent !== text) el.textContent = text;
      var display = text ? '' : 'none';
      if (el.style.display !== display) el.style.display = display;
    });
  }

  // Signed out, dsh 0.3 puts 设置 behind a "更多" menu. Show a 设置 button
  // that opens settings directly, through dsh's own ⌥⌘, shortcut.
  var ACCOUNT_SEL = 'button[aria-label="账号菜单"][data-signed-out="true"]';

  function restoreSettingsButton() {
    var btn = document.querySelector(ACCOUNT_SEL);
    if (!btn) return;
    var label = btn.querySelector('[class*="_label"]');
    if (label && label.firstChild && label.firstChild.nodeValue === '更多') {
      label.firstChild.nodeValue = '设置';
    }
    var use = btn.querySelector('use');
    if (use && use.getAttribute('href') !== '#dsw-icon-settings-outline-regular') {
      use.setAttribute('href', '#dsw-icon-settings-outline-regular');
      use.parentNode.removeAttribute('data-ds-icon');
    }
  }

  // With a chat account known, that button reads like the chat sidebar's
  // bottom row: avatar, nickname, "···". It still opens settings.
  function showProfile() {
    var btn = document.querySelector(ACCOUNT_SEL);
    if (!btn) return;
    var profile = null;
    try {
      profile = JSON.parse(localStorage.getItem('ds-chat-profile') || 'null');
    } catch (e) {
      return;
    }
    if (!profile || !profile.name) return;
    var label = btn.querySelector('[class*="_label"]');
    if (label && label.firstChild && label.firstChild.nodeValue !== profile.name) {
      label.firstChild.nodeValue = profile.name;
    }
    var avatar = btn.querySelector('.ds-avatar');
    if (!avatar) {
      avatar = document.createElement('span');
      avatar.className = 'ds-avatar';
      var img = document.createElement('img');
      img.alt = '';
      img.onerror = function () { img.remove(); };
      avatar.appendChild(img);
      btn.insertBefore(avatar, btn.firstChild);
    }
    var picture = avatar.querySelector('img');
    if (picture && profile.avatar && picture.getAttribute('src') !== profile.avatar) picture.src = profile.avatar;
  }

  ['pointerdown', 'click'].forEach(function (type) {
    document.addEventListener(
      type,
      function (e) {
        var t = e.target;
        if (!t || !t.closest || !t.closest(ACCOUNT_SEL)) return;
        e.stopPropagation();
        e.preventDefault();
        if (type !== 'click') return;
        window.dispatchEvent(
          new KeyboardEvent('keydown', {
            key: ',', code: 'Comma', keyCode: 188, metaKey: true, altKey: true,
            bubbles: true, cancelable: true,
          })
        );
      },
      true
    );
  });

  // Skills in the composer's menu: names stay (they are what you type), the
  // descriptions are shown in Chinese. Display only; the model still reads
  // the original skill files. A skill not listed keeps its own description.
  var SKILL_ZH = {
    'brainstorming': '动手做新功能、改行为之前，先把需求和设计聊清楚',
    'computer-use': '用电脑操作工具前必读：少打扰你、操作前征得同意、保护隐私',
    'dispatching-parallel-agents': '有两件以上互不依赖的任务时，分给多个智能体同时做',
    'dsh-doc': '查 DSH 本身的用法，或制作、调试 DSH 插件和技能',
    'dsh-upgrade-plugin': 'DSH 升级后插件加载不了时，查找、修复和升级插件',
    'executing-plans': '按写好的实施计划分步执行，中途停下检查',
    'finishing-a-development-branch': '代码写完、测试通过后，决定怎么合并收尾',
    'ios-ui-automation': '操作 iOS 模拟器或 USB 连接的 iPhone：看屏幕、点击、输入',
    'office': '新建、读取、修改 Word、PPT、Excel，转换和渲染 PDF',
    'receiving-code-review': '收到代码审查意见后，先核实再改，不盲目照做',
    'requesting-code-review': '任务完成或合并前，请人审查代码',
    'subagent-driven-development': '在当前会话里用子智能体执行计划中的独立任务',
    'systematic-debugging': '遇到 bug 或测试失败时，先找原因再提修法',
    'test-driven-development': '写功能或修 bug 前，先写测试',
    'using-git-worktrees': '开新功能前，用 git worktree 隔离出单独的工作目录',
    'using-superpowers': '对话开始时用：说明怎样查找和调用技能',
    'verification-before-completion': '宣布完成之前，先运行验证命令确认结果',
    'writing-plans': '多步骤任务动手前，先写实施计划',
    'writing-skills': '新建或修改技能，并验证它确实有效',
  };

  // The preset old sessions recorded (see migrate-dsh-data.mjs) is not a
  // choice for new ones.
  function hideLegacyPreset() {
    document.querySelectorAll('[role^="menuitem"], [role="option"]').forEach(function (row) {
      if ((row.textContent || '').indexOf('标准模式（旧会话）') !== -1 && row.style.display !== 'none') {
        row.style.display = 'none';
      }
    });
  }

  // Right sidebar start page: short names, as in the reference.
  var GUIDE_NAMES = { '工作区文件': '文件', '新建终端': '终端' };

  function shortGuideNames() {
    document
      .querySelectorAll('[class*="geFEbW_entryTitle"], [class*="zjup-W_title"]:not([class*="titleRow"])')
      .forEach(function (el) {
        var node = el.firstChild;
        if (node && node.nodeType === 3 && GUIDE_NAMES[node.nodeValue]) node.nodeValue = GUIDE_NAMES[node.nodeValue];
      });
  }

  function translateSkillDescriptions() {
    document.querySelectorAll('[role="listbox"] [role="option"]').forEach(function (option) {
      var name = option.querySelector('[class*="_itemName"]');
      if (!name) return;
      var zh = SKILL_ZH[(name.textContent || '').trim()];
      if (!zh) return;
      var desc = Array.prototype.find.call(option.children, function (el) {
        return el !== name && /_item(Desc|Description|Detail|Hint)/.test(el.className);
      }) || (name.nextElementSibling !== null ? name.nextElementSibling : null);
      if (desc && desc.firstChild && desc.firstChild.nodeValue !== zh) desc.firstChild.nodeValue = zh;
    });
  }

  // Tag the real composer input card with a stable class so theme.css can
  // style it. Its own class is a build-specific hash (uV2eYG_card), and the
  // stable-looking wrappers around it span the full window width — styling
  // those drew a box across the whole composer area instead of the input.
  function tagComposerCard() {
    var editor = document.querySelector('[data-composer-input]');
    if (!editor) return;
    var card = editor.closest('[data-composer-card]');
    if (card) card.classList.add('ds-composer-card');
  }

  // The model menu ships two groups for the same models: the plain DeepSeek
  // route, and modlens's wrapped copy of it. The wrapped one is a superset —
  // same model, same route underneath, plus it can read a pasted image — so
  // the plain group is only ever the worse choice, and having both means
  // picking between two entries whose names differ by a parenthetical.
  //
  // The suffix comes from modlens, which builds each label as
  // `${model.name ?? model.id} (modlens vision)`. It isn't configurable, so
  // trimming it here is the only place left. The group title gets the same
  // treatment, and the trigger button too, since the label also lands there.
  //
  // Text-only edits plus a display toggle: no node is added, moved, or
  // removed, so React keeps owning this subtree.
  var VISION_SUFFIX = /\s*\(modlens vision\)\s*$/;

  // Rename by editing text nodes only: the name spans have React children.
  function stripVisionSuffix(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    var node;
    while ((node = walker.nextNode())) {
      if (VISION_SUFFIX.test(node.nodeValue)) node.nodeValue = node.nodeValue.replace(VISION_SUFFIX, '');
    }
  }

  function tidyModelMenu() {
    // dsh 0.3 groups: section[data-menu-group] > [data-menu-group-heading].
    var groups = [];
    document.querySelectorAll('section[data-menu-group]').forEach(function (el) {
      var title = el.querySelector(':scope > [data-menu-group-heading]');
      if (!title || !el.querySelector('[data-model-id]')) return;
      var rows = [];
      el.querySelectorAll('[role="menuitemradio"]').forEach(function (row) {
        var model = row.querySelector('[data-model-id]');
        if (!model) return;
        rows.push({ row: row, id: model.getAttribute('data-model-id'), pro: /\bpro\b/i.test(row.textContent || '') });
      });
      // The mark remembers "this was the wrapped group" after the rename.
      if (VISION_SUFFIX.test((title.textContent || '').trim())) el.dataset.dsVisionGroup = '1';
      var vision = el.dataset.dsVisionGroup === '1';
      if (vision) stripVisionSuffix(el);
      groups.push({ el: el, title: title, rows: rows, vision: vision, name: (title.textContent || '').trim() });
    });

    // Which models each wrapped group offers, keyed by group title.
    var wrapped = {};
    groups.forEach(function (g) {
      if (!g.vision) return;
      wrapped[g.name] = wrapped[g.name] || {};
      g.rows.forEach(function (r) { wrapped[g.name][r.id] = true; });
    });

    // Pro rows are hidden everywhere. A plain row is hidden only when the
    // wrapped group really has the same model: dsh 0.3's V4.1-Flash reads
    // images itself, so modlens no longer wraps it and hiding the whole plain
    // group would remove the model altogether.
    groups.forEach(function (g) {
      var visible = 0;
      g.rows.forEach(function (r) {
        var duplicate = !g.vision && wrapped[g.name] && wrapped[g.name][r.id];
        var hide = r.pro || duplicate;
        var display = hide ? 'none' : '';
        if (r.row.style.display !== display) r.row.style.display = display;
        if (!hide) visible++;
      });
      var groupDisplay = visible ? '' : 'none';
      if (g.el.style.display !== groupDisplay) g.el.style.display = groupDisplay;
    });

    // A provider split across a plain and a wrapped group reads as one list:
    // drop the second copy of the heading.
    var shown = {};
    groups.forEach(function (g) {
      if (g.el.style.display === 'none') return;
      var display = shown[g.name] ? 'none' : '';
      if (g.title.style.display !== display) g.title.style.display = display;
      shown[g.name] = true;
    });

    document
      .querySelectorAll('[class*="_triggerLabel"], [class*="_cellValue"]')
      .forEach(function (el) {
        var name = el.textContent || '';
        if (VISION_SUFFIX.test(name)) stripVisionSuffix(el);
      });
  }

  // Context-usage ring next to send. Its aria-label reads "上下文已用 6%".
  // Tag low (<50) or high (>=50) so theme.css can fade the idle low state.
  // An unparseable label clears the tag, so the ring stays visible.
  var CTX_RE = /上下文已用\s*(\d+(?:\.\d+)?)\s*%/;
  function tagContextRing() {
    document.querySelectorAll('button[class*="JObwrW_trigger"]').forEach(function (btn) {
      var m = CTX_RE.exec(btn.getAttribute('aria-label') || '');
      if (!m) {
        delete btn.dataset.dsCtx;
        return;
      }
      var level = parseFloat(m[1]) < 50 ? 'low' : 'high';
      if (btn.dataset.dsCtx !== level) btn.dataset.dsCtx = level;
    });
  }

  // No hover bubbles: native title attributes move into aria-label (the
  // text stays for screen readers), and SVG <title> children are dropped.
  // Click-opened popovers are untouched: their ids are not in this list.
  function stripTitles() {
    document.querySelectorAll('[title]').forEach(function (el) {
      var t = el.getAttribute('title');
      if (!el.hasAttribute('aria-label') && t) el.setAttribute('aria-label', t);
      el.removeAttribute('title');
    });
    document.querySelectorAll('svg > title').forEach(function (el) { el.remove(); });
  }

  // New-session composer: the placeholder text (a plain text node, no
  // session id yet) uses the Claude Code wording.
  var PLACEHOLDER_OLD = /^(发消息或创建任务|描述你想要构建的内容)/;
  function tagPlaceholder() {
    document.querySelectorAll('[data-composer-placeholder]').forEach(function (el) {
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      var node;
      while ((node = walker.nextNode())) {
        if (PLACEHOLDER_OLD.test(node.nodeValue)) {
          node.nodeValue = '描述任务或提出问题';
        }
      }
    });
  }

  // Sidebar card and right panel end at the composer's bottom edge, so both
  // line up with it. Only when the composer sits at the bottom of the window
  // (conversation view); on the centred start page they keep their size.
  function alignToComposer() {
    var card = document.querySelector('.ds-composer-card');
    if (!card) return;
    var bottom = card.getBoundingClientRect().bottom;
    var root = document.documentElement;
    var sidePanel = document.querySelector('[class*="P3OORG_panel"]');
    if (bottom < window.innerHeight * 0.82) {
      root.style.removeProperty('--ds-side-h');
      if (sidePanel && sidePanel.dataset.dsAligned) {
        sidePanel.style.height = '';
        delete sidePanel.dataset.dsAligned;
      }
      return;
    }
    var side = document.querySelector('[class*="sidebarCol"]');
    if (side) {
      var h = Math.round(bottom - side.getBoundingClientRect().top);
      if (h > 0) root.style.setProperty('--ds-side-h', h + 'px');
    }
    if (sidePanel) {
      var ph = Math.round(bottom - sidePanel.getBoundingClientRect().top);
      if (ph > 0 && sidePanel.style.height !== ph + 'px') sidePanel.style.height = ph + 'px';
      sidePanel.dataset.dsAligned = '1';
    }
  }
  window.addEventListener('resize', alignToComposer);

  // Session row "⋯" menu gets a "下载会话" item. A capture-phase click
  // listener remembers which session's ⋯ button was clicked last. Any other
  // click clears it, so the item only appears for session menus.
  var SESSION_MENU_SEL = 'button[aria-label^="会话“"][aria-label$="”的操作"]';
  var SESSION_MENU_RE = /^会话“(.*)”的操作$/;
  var DOWNLOAD_SVG =
    '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor"' +
    ' stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M8 2.5v7.5"/><path d="M5 7l3 3 3-3"/><path d="M3 12.5h10"/></svg>';
  var lastSessionMenuTitle = null;
  var exportBusy = false;

  function sessionTitleOf(btn) {
    var m = SESSION_MENU_RE.exec(btn.getAttribute('aria-label') || '');
    return m ? m[1].trim() : null;
  }

  function findSessionMenuButton(title) {
    var buttons = document.querySelectorAll(SESSION_MENU_SEL);
    for (var i = 0; i < buttons.length; i++) {
      if (sessionTitleOf(buttons[i]) === title) return buttons[i];
    }
    return null;
  }

  // Last breadcrumb segment is the open session's title.
  function currentSessionTitle() {
    var segs = document.querySelectorAll('[class*="wSkVaW_crumbSeg"]');
    if (!segs.length) return null;
    return (segs[segs.length - 1].textContent || '').trim();
  }

  function closeOpenMenu() {
    var target = document.activeElement || document.body;
    target.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true, cancelable: true,
      })
    );
  }

  // Fires the header's session log export for `title`. Switches to that
  // session first if it isn't open. Gives up silently after 3 seconds.
  function exportSessionLog(title) {
    if (exportBusy) return;
    exportBusy = true;

    // dsh 0.3 keeps the export in the header's "更多操作" menu.
    function fire() {
      var more = document.querySelector('[class*="wSkVaW_header"] button[aria-label="更多操作"]');
      if (more) more.click();
      var tries = 0;
      var timer = setInterval(function () {
        var item = Array.prototype.find.call(
          document.querySelectorAll('[role="menuitem"]'),
          function (el) { return (el.textContent || '').trim() === '下载 Session 日志'; }
        );
        if (item || ++tries >= 30) {
          clearInterval(timer);
          if (item) item.click();
          exportBusy = false;
        }
      }, 100);
    }

    if (currentSessionTitle() === title) {
      fire();
      return;
    }

    var sessionBtn = findSessionMenuButton(title);
    if (!sessionBtn) {
      exportBusy = false;
      return;
    }
    var row = sessionBtn.closest('[class*="sessionRow"]') || sessionBtn.parentElement;
    if (!row) {
      exportBusy = false;
      return;
    }
    var leaf = Array.prototype.find.call(row.querySelectorAll('*'), function (el) {
      return el.childElementCount === 0 && (el.textContent || '').trim() === title;
    });
    (leaf || row).click();

    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      if (currentSessionTitle() === title) {
        clearInterval(timer);
        fire();
      } else if (tries >= 30) {
        clearInterval(timer);
        exportBusy = false;
      }
    }, 100);
  }

  document.addEventListener(
    'click',
    function (e) {
      var t = e.target;
      var btn = t && t.closest ? t.closest(SESSION_MENU_SEL) : null;
      lastSessionMenuTitle = btn ? sessionTitleOf(btn) : null;
    },
    true
  );

  function injectDownloadItem() {
    if (!lastSessionMenuTitle) return;
    var title = lastSessionMenuTitle;
    document.querySelectorAll('[role="menu"]').forEach(function (menu) {
      // Presence check instead of a menu-level flag: React may rebuild items.
      if (menu.querySelector('[data-ds-download-item]')) return;
      var items = Array.prototype.slice.call(menu.querySelectorAll('[role="menuitem"]'));
      var archive = null;
      items.forEach(function (item) {
        // startsWith: 0.3 appends the keyboard shortcut to the item's text.
        if ((item.textContent || '').trim().indexOf('归档会话') === 0) archive = item;
      });
      if (!archive || !items.length) return;

      // cloneNode drops React's listeners, so the only click handler is ours.
      var item = archive.cloneNode(true);
      item.removeAttribute('id');
      item.setAttribute('type', 'button');
      item.setAttribute('data-ds-download-item', '1');

      item.querySelectorAll('kbd, [class*="shortcut"], [class*="Shortcut"]').forEach(function (k) { k.remove(); });
      var walker = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
      var node;
      while ((node = walker.nextNode())) {
        if (node.data.trim() === '归档会话') node.data = '下载会话';
      }

      var tpl = document.createElement('template');
      tpl.innerHTML = DOWNLOAD_SVG;
      var newIcon = tpl.content.firstChild;
      var oldIcons = item.querySelectorAll('svg');
      if (oldIcons.length) {
        // The svg sits inside span[class*="_itemIcon"], not as a direct child
        // of item, so replaceChild on item throws. Swap the svg in place.
        oldIcons[0].replaceWith(newIcon);
        for (var i = 1; i < oldIcons.length; i++) oldIcons[i].remove();
      } else {
        item.insertBefore(newIcon, item.firstChild);
      }

      item.addEventListener('click', function (e) {
        e.preventDefault();
        closeOpenMenu();
        exportSessionLog(title);
      });

      var last = items[items.length - 1];
      last.parentNode.insertBefore(item, last.nextSibling);
    });
  }

  // dsh sizes the menu for 3 items, so our 4th item can run past the viewport.
  // Only menus holding our injected item are moved; others are left alone.
  function keepMenuInViewport() {
    document.querySelectorAll('[role="menu"]').forEach(function (menu) {
      if (!menu || !menu.querySelector('[data-ds-download-item]')) return;
      var rect = menu.getBoundingClientRect();
      var target = null;
      if (rect.bottom > window.innerHeight - 8) {
        target = Math.max(8, window.innerHeight - 8 - rect.height);
      } else if (rect.top < 8) {
        target = 8;
      }
      // Re-checked on every applyTweaks run, since dsh may rewrite style.top.
      if (target !== null) menu.style.top = target + 'px';
    });
  }

  // dsh bug: with a dropdown open, clicking its toggle closes it on
  // pointerdown, then the toggle's own click re-opens it. For the two toggles
  // below, a click on a toggle that was already open at pointerdown is
  // swallowed, so it only closes. Other dropdowns are not touched.
  var TOGGLE_SEL = 'button[aria-label="选择工作区"], button[class*="cubgiG_seat"]';
  var swallowToggle = null;
  var swallowTimer = null;

  function clearSwallow() {
    swallowToggle = null;
    if (swallowTimer) clearTimeout(swallowTimer);
    swallowTimer = null;
  }

  document.addEventListener(
    'pointerdown',
    function (e) {
      var t = e.target;
      var btn = t && t.closest ? t.closest(TOGGLE_SEL) : null;
      clearSwallow();
      if (btn && btn.getAttribute('aria-expanded') === 'true') {
        swallowToggle = btn;
        // Fallback: a press that never ends in a click must not leave the flag set.
        swallowTimer = setTimeout(clearSwallow, 1000);
      }
    },
    true
  );

  document.addEventListener(
    'click',
    function (e) {
      if (!swallowToggle) return;
      var btn = swallowToggle;
      clearSwallow();
      var t = e.target;
      if (t && t.closest && btn.contains(t)) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true
  );

  // Sidebar session list: dsh shows 5 sessions per workspace and folds the
  // rest behind an overflow button. Click each button element once so the
  // full list shows. theme.css hides the button. The dataset mark keeps it
  // from being clicked again.
  function expandSessionOverflow() {
    document
      .querySelectorAll('button[class*="bhn1Oq_sessionOverflowButton"]')
      .forEach(function (btn) {
        if (btn.dataset.dsExpanded === '1') return;
        btn.dataset.dsExpanded = '1';
        btn.click();
      });
  }

  // After the save dialog, dsh opens a "download started" modal that adds
  // nothing for the user. Only the success state is dismissed: the preparing
  // and error dialogs stay visible. The modal's own close button is clicked
  // so dsh resets its export state; hiding alone would leave it stuck.
  var EXPORT_DONE_TITLE = 'Session 导出已开始下载';
  var DIALOG_SEL = '[role="dialog"], [aria-modal="true"]';

  // Only dialogs are scanned, so a page with no open dialog costs one query.
  // A hidden portal root still holds its dialog in the DOM, so this still finds it.
  function findExportDoneTitle() {
    var dialogs = document.querySelectorAll(DIALOG_SEL);
    for (var d = 0; d < dialogs.length; d++) {
      var all = dialogs[d].querySelectorAll('*');
      for (var i = 0; i < all.length; i++) {
        var el = all[i];
        if (el.childElementCount === 0 && (el.textContent || '').trim() === EXPORT_DONE_TITLE) {
          return el;
        }
      }
    }
    return null;
  }

  // Portal root for the modal: the body child that holds the title. Returns
  // null when that child also holds the composer textarea, which means it is
  // the app root and must not be hidden.
  function exportModalRoot(title) {
    var node = title.closest(DIALOG_SEL) || title;
    while (node.parentElement && node.parentElement !== document.body) {
      node = node.parentElement;
    }
    if (!node.parentElement || node === document.body) return null;
    if (node.querySelector('[data-composer-input]')) return null;
    return node;
  }

  function exportCloseButton(scope) {
    var buttons = scope.querySelectorAll('button');
    for (var i = 0; i < buttons.length; i++) {
      var b = buttons[i];
      if ((b.textContent || '').trim() === '关闭' || b.getAttribute('aria-label') === '关闭') {
        return b;
      }
    }
    return null;
  }

  function dismissExportSuccessModal() {
    var title = findExportDoneTitle();
    if (!title) {
      // Modal is gone: clear the hide mark so a reused node shows again.
      var marked = document.querySelectorAll('[data-ds-hidden-export]');
      if (marked.length) {
        marked.forEach(function (el) {
          delete el.dataset.dsHiddenExport;
          el.style.display = '';
        });
      }
      return;
    }
    var root = exportModalRoot(title);
    var scope = root || title.closest(DIALOG_SEL);
    if (!scope) return;
    var close = exportCloseButton(scope);
    if (root) {
      if (root.dataset.dsHiddenExport === '1') return;
      root.dataset.dsHiddenExport = '1';
      root.style.display = 'none';
    }
    if (close) close.click();
  }

  // Flat ("单列表") view has session rows and no workspace rows. The mark
  // lives on body, not localStorage, so theme.css follows what is on screen.
  // Idempotent: writes only on change.
  function tagFlatMode() {
    var flat =
      !!document.querySelector('[class*="YDXeBa_sessionRow"]') &&
      !document.querySelector('[class*="YDXeBa_projectRow"], div[class*="bhn1Oq_groupSection"]');
    if (flat) {
      if (document.body.dataset.dsFlat !== '1') document.body.dataset.dsFlat = '1';
    } else if (document.body.dataset.dsFlat) {
      delete document.body.dataset.dsFlat;
    }
  }

  // First run only: switch the sidebar to dsh's 单列表 grouping. The flag
  // makes it run once, so a later manual switch back to 按工作区 is kept.
  // An attempt opens 视图选项, clicks 单列表, and sends Escape if the menu
  // is still open. Failed attempts retry on later passes, at most 5 in all.
  var FLAT_FLAG = 'ds-view-flat-applied';
  var FLAT_MAX_TRIES = 5;
  var FLAT_GAP_MS = 1000;
  var flatTries = 0;
  var flatBusy = false;
  var flatNextAt = 0;

  function flatFlagSet() {
    try {
      return localStorage.getItem(FLAT_FLAG) === '1';
    } catch (e) {
      // Storage unavailable: treat as done, so the switch cannot repeat on every pass.
      return true;
    }
  }

  function setFlatFlag() {
    try {
      localStorage.setItem(FLAT_FLAG, '1');
    } catch (e) {
      // Nothing to do: the next launch simply tries again.
    }
  }

  function findMenuItem(text) {
    var items = document.querySelectorAll(
      '[role="menu"] [role="menuitem"], [role="menu"] [role="menuitemradio"]'
    );
    for (var i = 0; i < items.length; i++) {
      if ((items[i].textContent || '').trim() === text) return items[i];
    }
    return null;
  }

  function applyFlatDefault() {
    if (flatBusy || flatFlagSet()) return;
    tagFlatMode();
    // Already flat (chosen by hand earlier): only record that the default ran.
    if (document.body.dataset.dsFlat === '1' || flatTries >= FLAT_MAX_TRIES) {
      setFlatFlag();
      return;
    }
    if (Date.now() < flatNextAt) return;
    var viewBtn = document.querySelector('button[aria-label="视图选项"]');
    if (!viewBtn) return;

    flatBusy = true;
    flatTries++;
    viewBtn.click();
    setTimeout(function () {
      var item = findMenuItem('单列表');
      if (item) {
        item.click();
        // dsh normally closes the menu on pick. Escape covers the case it does not.
        setTimeout(function () {
          if (document.querySelector('[role="menu"]')) closeOpenMenu();
        }, 150);
      } else if (document.querySelector('[role="menu"]')) {
        // The menu we just opened did not offer 单列表: close it, retry later.
        closeOpenMenu();
      }
      setTimeout(function () {
        flatBusy = false;
        flatNextAt = Date.now() + FLAT_GAP_MS;
        tagFlatMode();
        if (document.body.dataset.dsFlat === '1' || flatTries >= FLAT_MAX_TRIES) setFlatFlag();
      }, 300);
    }, 150);
  }

  // One file, one card: when a reply both edits a file and delivers it, dsh
  // draws an "edited" card and a "delivered" card. The delivered one stays and
  // takes over the +/- counts, which still open the diff. Matched by full path;
  // cards listing several edited files are left alone.
  var oneCardStyle = document.createElement('style');
  oneCardStyle.textContent =
    '[data-changed-files][data-ds-merged]{display:none!important}' +
    '.ds-file-counts{pointer-events:auto;position:relative;z-index:2;margin-left:10px;cursor:pointer;font-size:14px}' +
    '.ds-file-counts>span+span{margin-left:6px}';
  document.head.appendChild(oneCardStyle);

  // stripTitles removes the title attribute, so read what React was given.
  function deliveredPath(card) {
    var btn = card.querySelector('button[class*="_cardPreview"]');
    var key = btn && Object.keys(btn).find(function (k) { return k.indexOf('__reactProps$') === 0; });
    return key ? btn[key].title : null;
  }

  function mergeFileCards() {
    var used = new Set();
    document.querySelectorAll('[data-changed-files]').forEach(function (edited) {
      var target = null;
      var next = edited.nextElementSibling;
      var full = edited.hasAttribute('data-single') && edited.querySelector(':scope > span[hidden]');
      if (full && next && next.hasAttribute('data-after-changes')) {
        target = Array.prototype.find.call(next.querySelectorAll('[data-presented-file]'), function (card) {
          return deliveredPath(card) === full.textContent;
        });
      }
      var name = target && target.querySelector('[class*="_fileName"]');
      if (edited.hasAttribute('data-ds-merged') !== !!name) edited.toggleAttribute('data-ds-merged', !!name);
      if (!name) return;
      var from = edited.querySelector('[class*="_statCounts"]');
      var counts = name.querySelector('.ds-file-counts');
      if (!counts) {
        counts = document.createElement('span');
        counts.className = 'ds-file-counts';
        name.appendChild(counts);
      }
      counts.onclick = function (e) {
        e.stopPropagation();
        edited.querySelector('button').click();
      };
      if (from && counts.innerHTML !== from.innerHTML) counts.innerHTML = from.innerHTML;
      used.add(counts);
    });
    document.querySelectorAll('.ds-file-counts').forEach(function (el) { if (!used.has(el)) el.remove(); });
  }

  function applyTweaks() {
    forkKey();
    approvalWords();
    mergeFileCards();
    tagComposerCard();
    tidyModelMenu();
    shortenModelLabel();
    classicRunStatus();
    restoreSettingsButton();
    showProfile();
    translateSkillDescriptions();
    shortGuideNames();
    hideLegacyPreset();
    tagContextRing();
    tagPlaceholder();
    stripTitles();
    alignToComposer();
    injectDownloadItem();
    keepMenuInViewport();
    expandSessionOverflow();
    dismissExportSuccessModal();
    tagFlatMode();
    applyFlatDefault();
  }

  // the permission's internal name, in the sentence of an approval card
  function approvalWords() {
    document.querySelectorAll('[data-ds-confirm-btn]').forEach(function (b) {
      var card = b;
      for (var i = 0; i < 6 && card.parentElement && card.textContent.indexOf('danger-full-access') < 0; i++) card = card.parentElement;
      var walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
      var n;
      while ((n = walker.nextNode())) {
        if (n.nodeValue.indexOf('使用 danger-full-access 权限') >= 0) n.nodeValue = n.nodeValue.replace('使用 danger-full-access 权限', '使用完全访问权限');
      }
    });
  }

  // 文件夹 and 模式 on the start page: dsh's buttons only ever open their list.
  // A second click shuts it, as every other menu does.
  window.addEventListener('click', function (e) {
    var b = e.isTrusted && e.target.closest && e.target.closest('[class*="heroWorkspaceRow"] button[aria-expanded="true"]');
    if (!b || !document.querySelector('[role="menu"]')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    closeOpenMenu();
  }, true);

  // info-panel.js moves this command to ⌥⌘F
  function forkKey() {
    document.querySelectorAll('[role="menuitem"][aria-keyshortcuts="Shift+Meta+F"] kbd').forEach(function (k) {
      if (k.textContent === '⇧') k.textContent = '⌥';
    });
  }

  applyTweaks();
  var observer = new MutationObserver(applyTweaks);
  // aria-label is observed too: the context ring's percentage changes
  // through an attribute, which the childList/characterData config misses.
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['aria-label', 'data-ds-profile'],
  });
})();
