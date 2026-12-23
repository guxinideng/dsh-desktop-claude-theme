// dsh prints failures as a red wall of text. Show a short card instead: what
// happened in plain words, a button to copy the original, and the original
// itself folded away. dsh's own element stays in the page, hidden.
(() => {
  if (window.__dsErrorCard) return;
  window.__dsErrorCard = true;

  const style = document.createElement('style');
  style.textContent = `
    [data-ds-errored] { display: none !important; }
    .ds-err { box-sizing: border-box; width: 100%; max-width: var(--dsw-chat-content-max-width, 720px); margin: 6px auto; color: var(--dsw-alias-label-secondary); font-size: 13.5px; line-height: 1.6; text-align: left; }
    .ds-err-title { display: flex; align-items: center; gap: 8px; color: var(--dsw-alias-label-primary); }
    .ds-err-title::before { content: ""; flex: none; width: 6px; height: 6px; border-radius: 50%; background: rgb(204,120,92); }
    .ds-err-hint, .ds-err-actions, .ds-err pre { margin-left: 14px !important; }
    .ds-err-actions { display: flex; gap: 14px; margin-top: 2px; }
    .ds-err button { padding: 0; border: 0; background: none; color: var(--dsw-alias-label-caption, #8a857a); font: inherit; font-size: 13px; cursor: pointer; outline: none; }
    .ds-err button:hover { color: var(--dsw-alias-label-primary); }
    .ds-err pre { margin: 10px 0 0; max-height: 180px; overflow: auto; scrollbar-width: none; white-space: pre-wrap; word-break: break-all; font-size: 12px; color: var(--dsw-alias-label-secondary); user-select: text; }
  `;
  document.head.appendChild(style);

  // first match wins
  const KINDS = [
    [/working-directory|directory does not exist/i, '工作文件夹不见了，可能被移走或删掉了。换个文件夹开新会话就能继续。'],
    [/corrupt|torn JSONL|Zstandard/i, '会话记录文件损坏了，这个会话读不出来。其他会话不受影响。'],
    [/401|invalid.{0,10}api.?key|API key 无效|密钥无效/i, 'API key 不对或已失效，到 设置 → 模型 里检查。'],
    [/402|insufficient|余额|quota|额度/i, '账户余额或额度不够了。'],
    [/429|rate.?limit|too many/i, '请求太频繁，过一会儿再试。'],
    [/context.{0,20}(length|window)|maximum context|上下文/i, '对话太长，超过了模型能装下的量。开个新会话接着做。'],
    [/ECONN|ENOTFOUND|ETIMEDOUT|fetch failed|network|timeout|超时|网络/i, '网络连不上，检查网络或代理后重试。'],
    [/\b5\d\d\b|server error|overloaded|繁忙/i, 'DeepSeek 服务端出错或太忙，过一会儿再试。'],
  ];

  const SOURCES = [
    ['[class*="_openError"]', '这个会话打不开'],
    ['[class*="_turnErrorCopy"]', '这一轮没跑成'],
  ];

  function build(title, text) {
    const card = document.createElement('div');
    card.className = 'ds-err';
    const hint = (KINDS.find(([re]) => re.test(text)) || [null, '出了点问题。可以复制错误发给别人看。'])[1];
    const add = (tag, cls, content, parent = card) => {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      if (content) el.textContent = content;
      parent.appendChild(el);
      return el;
    };
    add('div', 'ds-err-title', title);
    add('div', 'ds-err-hint', hint);
    const actions = add('div', 'ds-err-actions');
    const copy = add('button', '', '复制错误', actions);
    const more = add('button', '', '查看原文', actions);
    const raw = add('pre', '', text);
    raw.hidden = true;
    for (const b of [copy, more]) b.type = 'button';
    copy.addEventListener('click', async () => {
      const ok = await window.dshDesktop?.copyText(text).catch(() => false);
      copy.textContent = ok ? '已复制' : '复制失败';
      setTimeout(() => { copy.textContent = '复制错误'; }, 1500);
    });
    more.addEventListener('click', () => {
      raw.hidden = !raw.hidden;
      more.textContent = raw.hidden ? '查看原文' : '收起原文';
    });
    return card;
  }

  function apply() {
    for (const [selector, title] of SOURCES) {
      for (const source of document.querySelectorAll(selector)) {
        const text = source.textContent.trim();
        if (!text) continue;
        let card = source.nextElementSibling;
        if (!card || !card.classList.contains('ds-err') || card.dataset.text !== text) {
          if (card && card.classList.contains('ds-err')) card.remove();
          card = build(title, text);
          card.dataset.text = text;
          source.after(card);
        }
        source.setAttribute('data-ds-errored', '');
      }
    }
    // a card whose source React has removed
    for (const card of document.querySelectorAll('.ds-err')) {
      if (!card.previousElementSibling?.hasAttribute('data-ds-errored')) card.remove();
    }
  }

  apply();
  new MutationObserver(apply).observe(document.body, { childList: true, subtree: true });
})();
