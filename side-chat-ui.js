// The side chat view (mounted into the right sidebar by info-panel.js) and the
// quote replies started from a text selection.
(() => {
  if (window.__dsSide) return;

  const style = document.createElement('style');
  style.textContent = `
    .ds-side { display: flex; flex-direction: column; box-sizing: border-box; width: 100%; height: 100%; padding: 14px 14px 16px; font-size: 13.5px; line-height: 1.55; color: var(--dsw-alias-label-primary); }
    .ds-side * { box-sizing: border-box; outline: none; }
    .ds-side-back { display: flex; align-items: center; gap: 6px; align-self: flex-start; margin: 0 0 12px 6px; padding: 0; border: 0; background: none; color: var(--dsw-alias-label-secondary, #6f6a60); font: inherit; font-size: 13px; cursor: pointer; }
    .ds-side-back svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 1.2; stroke-linecap: round; stroke-linejoin: round; }
    .ds-side-log { flex: 1; min-height: 0; overflow: auto; scrollbar-width: none; }
    .ds-side-msg { white-space: pre-wrap; word-break: break-word; margin: 0 0 12px; padding: 0 6px; }
    .ds-side-msg[data-role="user"] { margin-left: auto; width: fit-content; max-width: 92%; padding: 7px 12px; border-radius: 14px; background: var(--dsw-alias-bg-layer-1); }
    .ds-side-quote { margin: 0 6px 6px auto; width: fit-content; max-width: 92%; padding: 1px 0 1px 9px; border-left: 2px solid var(--dsw-alias-border-l4, rgba(0,0,0,.18)); color: var(--dsw-alias-label-caption, #8a857a); font-size: 12.5px; line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .ds-side-pending.ds-side-quote { margin-left: 6px; }
    .ds-side-msg[data-role="assistant"] { line-height: 1.75; margin-top: 4px; }
    .ds-side-msg span { animation: ds-side-in .45s ease-out; }
    .ds-side-wait { color: var(--dsw-alias-label-caption, #8a857a); animation: ds-side-pulse 1.4s ease-in-out infinite; }
    @keyframes ds-side-in { from { opacity: 0; } }
    @keyframes ds-side-pulse { 50% { opacity: .35; } }
    .ds-side textarea { width: 100%; resize: none; max-height: 140px; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l4, rgba(0,0,0,.12)); border-radius: 16px; background: var(--dsw-alias-bg-base); color: inherit; font: inherit; }
    #ds-reply { position: fixed; z-index: 1000; box-sizing: border-box; width: 340px; padding: 10px 12px; border-radius: 18px; background: var(--dsw-alias-bg-base); box-shadow: 0 0 0 .5px rgba(40,36,32,.18), 0 10px 30px rgba(40,36,32,.14); font-size: 13.5px; }
    #ds-reply * { box-sizing: border-box; outline: none; }
    #ds-reply .q { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin-bottom: 6px; padding-left: 9px; border-left: 3px solid var(--dsw-alias-border-l4, rgba(0,0,0,.14)); color: var(--dsw-alias-label-secondary); line-height: 1.5; }
    #ds-reply .row { display: flex; align-items: flex-end; gap: 8px; }
    #ds-reply textarea { flex: 1; resize: none; max-height: 120px; padding: 4px 0; border: 0; background: none; color: var(--dsw-alias-label-primary); font: inherit; line-height: 1.5; }
    #ds-reply button, #ds-quotes button { flex: none; border: 0; background: none; padding: 0; width: 24px; height: 24px; cursor: pointer; color: var(--dsw-alias-label-secondary); }
    #ds-quotes { display: flex; flex-direction: column; gap: 6px; padding: 8px 8px 0; max-height: 168px; overflow: auto; scrollbar-width: none; }
    #ds-quotes .item { display: flex; align-items: center; gap: 8px; padding: 5px 6px 5px 10px; border-radius: 12px; background: var(--dsw-alias-bg-layer-1); font-size: 13px; color: var(--dsw-alias-label-secondary); }
    #ds-quotes .text { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
    #ds-quotes .tag { flex: none; padding: 1px 8px; border-radius: 9px; background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,.06)); font-size: 12px; }
    #ds-reply svg, #ds-quotes svg { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 1.3; stroke-linecap: round; stroke-linejoin: round; vertical-align: -2px; }
    body:has(#ds-quotes) button[aria-label="发送消息"] { opacity: 1 !important; }
    [data-selection-action-bar] button + button { border-left: 1px solid var(--dsw-alias-border-l4, rgba(0,0,0,.08)) !important; }
  `;
  document.head.appendChild(style);

  // one conversation per session, kept until the window closes
  const chats = new Map();

  function chatFor(id) {
    if (chats.has(id)) return chats.get(id);
    const el = document.createElement('div');
    el.className = 'ds-side';
    el.innerHTML = '<button type="button" class="ds-side-back"><svg viewBox="0 0 16 16"><path d="M10 3.5 5.5 8l4.500 4.500"/></svg>侧边对话</button><div class="ds-side-log"></div><div class="ds-side-pending"></div><textarea rows="1" placeholder="侧边提问" aria-label="侧边提问"></textarea>';
    const chat = { el, id, messages: [], quote: '', busy: false };
    el.querySelector('.ds-side-back').addEventListener('click', () => window.__dshInfoPanel?.show('info'));
    const input = el.querySelector('textarea');
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
      e.preventDefault();
      send(chat);
    });
    input.addEventListener('input', () => {
      input.style.height = 'auto';
      input.style.height = `${input.scrollHeight}px`;
    });
    chats.set(id, chat);
    return chat;
  }

  // long paths in a quote keep only the name
  const brief = (text) => text.replace(/(?:\/[^\/\s「」]+){3,}/g, (p) => p.split('/').pop());

  function add(chat, role, text) {
    const log = chat.el.querySelector('.ds-side-log');
    const node = document.createElement('div');
    node.className = 'ds-side-msg';
    node.dataset.role = role;
    node.textContent = text;
    log.appendChild(node);
    log.scrollTop = log.scrollHeight;
    return node;
  }

  function showQuote(chat) {
    const box = chat.el.querySelector('.ds-side-pending');
    box.textContent = brief(chat.quote);
    box.className = chat.quote ? 'ds-side-pending ds-side-quote' : 'ds-side-pending';
  }

  window.dshDesktop?.onSideChunk?.((id, piece) => {
    const chat = chats.get(id);
    const node = chat?.answer;
    if (!node) return;
    node.querySelector('.ds-side-wait')?.remove();
    node.appendChild(Object.assign(document.createElement('span'), { textContent: piece }));
    const log = chat.el.querySelector('.ds-side-log');
    log.scrollTop = log.scrollHeight;
  });

  async function send(chat) {
    const input = chat.el.querySelector('textarea');
    const question = input.value.trim();
    if (!question || chat.busy) return;
    const content = chat.quote ? `关于这段内容：\n「${chat.quote}」\n\n${question}` : question;
    if (chat.quote) {
      const q = add(chat, 'quote', brief(chat.quote));
      q.className = 'ds-side-quote';
    }
    add(chat, 'user', question);
    chat.messages.push({ role: 'user', content });
    chat.quote = '';
    showQuote(chat);
    input.value = '';
    input.style.height = 'auto';
    chat.busy = true;
    const answer = add(chat, 'assistant', '');
    answer.innerHTML = '<span class="ds-side-wait">思考中…</span>';
    chat.answer = answer;
    let res;
    try {
      res = await window.dshDesktop.sideAsk(chat.id, chat.messages);
    } catch {
      res = null;
    }
    chat.busy = false;
    chat.answer = null;
    if (res && res.ok) {
      // the last pieces can arrive after the reply itself
      if (answer.textContent !== res.text) answer.textContent = res.text;
      chat.messages.push({ role: 'assistant', content: res.text });
    } else {
      answer.textContent = (res && res.error) || '出错了';
      chat.messages.pop();
    }
  }

  window.__dsSide = { element: (id) => chatFor(id || '').el };

  // ---- quote replies -------------------------------------------------
  // dsh's own selection bar (引用文本) gets 支线对话 beside it, and 引用文本
  // opens a small reply box. Each Enter parks one quote + reply above the
  // composer; they all go out together with the next message.
  const sessionId = () => document.querySelector('[class*="P3OORG_panel"]')?.getAttribute('data-sidebar-right-session') || '';
  const parked = new Map(); // session id -> [{ quote, reply }]
  const listFor = (id) => parked.get(id) || parked.set(id, []).get(id);
  const ARROW = '<svg viewBox="0 0 16 16"><path d="M8 13V3M4 7l4-4 4 4"/></svg>';
  const REPLY = '<svg viewBox="0 0 16 16"><path d="M6.5 4 3 7.5 6.5 11M3 7.500h6a4 4 0 0 1 4 4v.5"/></svg>';
  const CROSS = '<svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8"/></svg>';

  let box = null;
  const closeBox = () => {
    box?.remove();
    box = null;
  };

  function openBox(quote, rect) {
    closeBox();
    box = document.createElement('div');
    box.id = 'ds-reply';
    box.innerHTML = `<div class="q"></div><div class="row"><textarea rows="1" placeholder="回复" aria-label="回复"></textarea><button type="button" aria-label="添加">${ARROW}</button></div>`;
    box.querySelector('.q').textContent = quote;
    const input = box.querySelector('textarea');
    const keep = () => {
      listFor(sessionId()).push({ quote, reply: input.value.trim() });
      closeBox();
      paint();
      document.querySelector('[data-composer-input]')?.focus();
    };
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') closeBox();
      if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
      e.preventDefault();
      keep();
    });
    input.addEventListener('input', () => {
      input.style.height = 'auto';
      input.style.height = `${input.scrollHeight}px`;
    });
    box.querySelector('button').addEventListener('click', keep);
    document.body.appendChild(box);
    const edge = (document.querySelector('[class*="sidebarCol"]')?.getBoundingClientRect().right || 0) + 8;
    const left = Math.min(Math.max(edge, rect.left + rect.width / 2 - box.offsetWidth / 2), innerWidth - box.offsetWidth - 8);
    const above = rect.top - box.offsetHeight - 8;
    box.style.left = `${left}px`;
    box.style.top = `${above > 8 ? above : Math.min(rect.bottom + 8, innerHeight - box.offsetHeight - 8)}px`;
    input.focus();
  }

  // Rows above the composer for the open session.
  let painted = '';
  function paint() {
    const card = [...document.querySelectorAll('.ds-composer-card')].find((c) => c.getClientRects().length);
    const list = parked.get(sessionId()) || [];
    let rows = document.getElementById('ds-quotes');
    const key = `${sessionId()}|${JSON.stringify(list)}`;
    if (rows && rows.parentElement === card && key === painted) return;
    painted = key;
    rows?.remove();
    if (!card || !list.length) return;
    rows = document.createElement('div');
    rows.id = 'ds-quotes';
    list.forEach((item, i) => {
      const row = document.createElement('div');
      row.className = 'item';
      row.innerHTML = `${REPLY}<span class="text"></span>${item.reply ? '<span class="tag">附带回复</span>' : ''}<button type="button" aria-label="删除">${CROSS}</button>`;
      row.querySelector('.text').textContent = `“${item.quote.replace(/\s+/g, ' ')}”`;
      row.querySelector('button').addEventListener('click', () => { list.splice(i, 1); paint(); });
      rows.appendChild(row);
    });
    card.prepend(rows);
  }
  setInterval(paint, 400);

  // Puts the parked quotes in front of whatever is typed, then presses send.
  let sending = false;
  function flush() {
    const editor = document.querySelector('[data-composer-input]');
    const id = sessionId();
    const list = parked.get(id);
    if (!editor || !list?.length || sending) return;
    sending = true;
    const typed = editor.textContent.trim();
    const block = list.map((q) => q.quote.split('\n').map((l) => `> ${l}`).join('\n') + (q.reply ? `\n\n${q.reply}` : '')).join('\n\n');
    editor.focus();
    const range = document.createRange();
    range.setStart(editor.querySelector('p') || editor, 0);
    range.collapse(true);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    setTimeout(() => {
      // as a paste: typing it in would swallow the line breaks
      const data = new DataTransfer();
      data.setData('text/plain', typed ? `${block}\n\n` : block);
      editor.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
      parked.delete(id);
      paint();
      setTimeout(() => {
        document.querySelector('button[aria-label="发送消息"]')?.click();
        sending = false;
      }, 200);
    }, 30);
  }
  const pending = () => !!parked.get(sessionId())?.length;
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing || !pending()) return;
    if (!e.target.closest?.('[data-composer-input]')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    flush();
  }, true);
  // a disabled send button (nothing typed) gets no click, so go by position
  window.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !pending()) return;
    const r = document.querySelector('button[aria-label="发送消息"]')?.getBoundingClientRect();
    if (!r || e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    e.preventDefault();
    flush();
  }, true);
  window.addEventListener('click', (e) => {
    const b = e.target.closest?.('button[aria-label="发送消息"]');
    if (b && (pending() || (sending && e.isTrusted))) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);

  const selected = () => {
    const sel = getSelection();
    const text = sel?.toString().trim();
    return text && sel.rangeCount ? { text: text.slice(0, 4000), rect: sel.getRangeAt(0).getBoundingClientRect() } : null;
  };

  function askOnSide(text) {
    window.__dshInfoPanel?.show('side');
    const chat = chatFor(sessionId());
    chat.quote = text;
    showQuote(chat);
    setTimeout(() => chat.el.querySelector('textarea').focus(), 200);
  }

  window.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-selection-action-bar] button');
    if (!b) return;
    const own = b.hasAttribute('data-ds-side-ask');
    if (!own && b.getAttribute('aria-label') !== '引用文本') return;
    const pick = selected();
    if (!pick) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    getSelection().removeAllRanges();
    if (own) askOnSide(pick.text);
    else openBox(pick.text, pick.rect);
  }, true);

  new MutationObserver(() => {
    const bar = document.querySelector('[data-selection-action-bar]');
    const first = bar?.querySelector('button');
    if (!first || bar.querySelector('[data-ds-side-ask]')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = first.className;
    b.textContent = '支线对话';
    b.setAttribute('data-ds-side-ask', '');
    b.addEventListener('pointerdown', (e) => e.preventDefault());
    bar.appendChild(b);
  }).observe(document.body, { childList: true, subtree: true });

  document.addEventListener('mousedown', (e) => { if (!box?.contains(e.target)) closeBox(); });
})();
