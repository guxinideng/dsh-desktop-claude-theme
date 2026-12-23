// Agent 页顶部会话标题：点一下就地改名，回车或失焦保存，Esc 取消。
//
// 原生改名走的是 DSH 的 session.rename 快捷键（⌘⌥G，对当前会话打开原生改名框）。
// 注入脚本拿不到主进程的 RPC 通道，所以这里不直接调接口：先触发同一个快捷键，
// 再把新名字填进原生改名框并回车，由原生校验与保存。原生框没出现就放弃并还原。
// 手动改名上限 8 个字符（按 Unicode 码点计，汉字一个算一个）。
(() => {
  if (window.__dsAgentTitle) return;
  window.__dsAgentTitle = true;

  const MAX_CHARS = 8;
  const ROW_SEL = '[class*="wSkVaW_titleRow"]';
  const SEG_SEL = '[class*="wSkVaW_crumbSeg"]';
  const DIALOG_INPUT_SEL = '[class*="renameInput"]';

  const style = document.createElement('style');
  style.id = 'ds-agent-title-style';
  style.textContent = `
    [class*="wSkVaW_crumbSeg"] { cursor: text; }
    [class*="wSkVaW_crumbSeg"][data-ds-editing] { color: transparent !important; }
    [data-ds-editing] > :not(.ds-title-input) { visibility: hidden; }
    .ds-title-input {
      position: absolute; left: 0; top: 0; width: 100%; height: 100%;
      box-sizing: border-box; margin: 0; padding: 0 0 1px;
      border: 0; border-bottom: 1px solid currentColor; border-radius: 0;
      background: transparent; color: inherit; font: inherit; line-height: inherit;
      outline: none; box-shadow: none; -webkit-appearance: none; appearance: none;
    }
    .ds-title-input:focus, .ds-title-input:focus-visible { outline: none; box-shadow: none; }
    .ds-title-input::selection { background: rgba(127, 127, 127, 0.28); }
  `;
  document.head.appendChild(style);

  const chars = (s) => Array.from(s);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // 触发原生改名框，填入新名字并回车。返回是否真的保存（框消失）。
  async function nativeRename(name) {
    const target = document.activeElement && document.activeElement !== document.body
      ? document.activeElement : document.body;
    const opts = { key: 'g', code: 'KeyG', metaKey: true, altKey: true, bubbles: true, cancelable: true };
    target.dispatchEvent(new KeyboardEvent('keydown', opts));
    target.dispatchEvent(new KeyboardEvent('keyup', opts));

    let input = null;
    for (let i = 0; i < 25 && !input; i++) {
      await sleep(40);
      input = document.querySelector(DIALOG_INPUT_SEL);
    }
    if (!input) return false;

    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(input, name);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await sleep(0);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }));

    for (let i = 0; i < 60; i++) {
      await sleep(50);
      if (!document.querySelector(DIALOG_INPUT_SEL)) return true;
    }
    // 原生框还在（多半是重名或校验失败）：按 Esc 关掉，不保存。
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
    return false;
  }

  function currentTitleSeg() {
    const row = document.querySelector(ROW_SEL);
    if (!row) return null;
    const segs = row.querySelectorAll(SEG_SEL);
    return segs.length ? segs[segs.length - 1] : null;
  }

  function beginEdit(seg) {
    if (seg.dataset.dsEditing !== undefined) return;
    const original = (seg.textContent || '').trim();
    const cs = getComputedStyle(seg);
    if (cs.position === 'static') seg.style.position = 'relative';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'ds-title-input';
    input.style.color = cs.color;
    input.style.font = cs.font;
    input.value = original;
    seg.dataset.dsEditing = '';
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('spellcheck', 'false');
    input.setAttribute('aria-label', original);
    seg.appendChild(input);

    let done = false;
    const finish = async (save) => {
      if (done) return;
      done = true;
      const next = input.value.trim();
      input.remove();
      delete seg.dataset.dsEditing;
      if (!save || next === '' || next === original) return;
      // 原生未保存时什么都不动：标题文本由 React 管理，不去改它的节点。
      await nativeRename(next);
    };

    input.addEventListener('input', () => {
      if (chars(input.value).length > MAX_CHARS) {
        const pos = input.selectionStart;
        input.value = chars(input.value).slice(0, MAX_CHARS).join('');
        try { input.setSelectionRange(pos, pos); } catch (_) { /* ignore */ }
      }
    });
    input.addEventListener('keydown', (e) => {
      e.stopPropagation(); // 不让 DSH 的全局快捷键抢走输入
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        finish(true);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        input.value = original;
        finish(false);
      }
    });
    input.addEventListener('keyup', (e) => e.stopPropagation());
    input.addEventListener('blur', () => finish(true));
    input.addEventListener('mousedown', (e) => e.stopPropagation());
    input.addEventListener('click', (e) => e.stopPropagation());

    requestAnimationFrame(() => {
      input.focus({ preventScroll: true });
      input.setSelectionRange(input.value.length, input.value.length);
    });
  }

  // 事件委托：点击标题段进入编辑。不依赖 React 的 onClick，避免改动它的节点。
  document.addEventListener('click', (e) => {
    const seg = e.target && e.target.closest ? e.target.closest(SEG_SEL) : null;
    if (!seg) return;
    const row = seg.closest(ROW_SEL);
    if (!row || seg !== currentTitleSeg()) return;
    beginEdit(seg);
  }, true);
})();
