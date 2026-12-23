// 流式输出：正在生成的回复里，新出现的块（段落、列表项、代码块、标题）轻微弹跳上浮。
//
// 只做三件事，避免破坏 React 渲染：
// 1. 不改写任何文本节点，只给新增的元素加 data-ds-enter 属性，动画全在 CSS 里。
// 2. 只对"已经存在的回复容器里新增的块"生效。容器本身是新插入的（切换会话、
//    首次渲染历史消息）时，里面原有的块一律只登记、不动画。
// 3. 每帧最多动画若干块，长回复不会一次性排一大堆动画；尊重 prefers-reduced-motion。
(() => {
  if (window.__dsStreamEffect) return;
  window.__dsStreamEffect = true;

  // 回复正文容器。DSH 的类名带哈希，这里用子串匹配（与 theme.css 的写法一致）。
  const REPLY_SEL = '[class*="markdown"], [class*="Markdown"]';
  const BLOCK_TAGS = new Set(['P', 'LI', 'PRE', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE', 'TABLE', 'DIV']);
  const MAX_PER_FRAME = 8;
  const STYLE_ID = 'ds-stream-effect-style';

  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce && reduce.matches) return;

  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    @keyframes ds-stream-in {
      0%   { opacity: 0; transform: translate3d(0, 6px, 0) scale(0.985); }
      55%  { opacity: 1; transform: translate3d(0, -1.5px, 0) scale(1.004); }
      100% { opacity: 1; transform: none; }
    }
    [data-ds-enter] {
      animation: ds-stream-in 380ms cubic-bezier(0.34, 1.4, 0.64, 1) both;
      will-change: transform, opacity;
    }
    @media (prefers-reduced-motion: reduce) {
      [data-ds-enter] { animation: none !important; }
    }
  `;
  document.head.appendChild(style);

  // 已登记过的容器，WeakSet 不阻止回收。
  const known = new WeakSet();
  const queue = [];
  let scheduled = false;

  function markInitial(container) {
    known.add(container);
  }

  function enqueueNew(container) {
    for (const child of container.children) {
      if (child.dataset.dsSeen !== undefined) continue;
      child.dataset.dsSeen = '';
      if (!BLOCK_TAGS.has(child.tagName)) continue;
      queue.push(child);
    }
    if (!scheduled && queue.length) {
      scheduled = true;
      requestAnimationFrame(flush);
    }
  }

  function flush() {
    scheduled = false;
    let n = 0;
    while (queue.length && n < MAX_PER_FRAME) {
      const el = queue.shift();
      if (!el.isConnected) continue;
      el.setAttribute('data-ds-enter', '');
      n++;
    }
    if (queue.length) {
      scheduled = true;
      requestAnimationFrame(flush);
    }
  }

  // 动画结束后移除属性，之后 CSS 不再生效，也不会残留动画状态。
  document.addEventListener('animationend', (e) => {
    const el = e.target;
    if (el && el.hasAttribute && el.hasAttribute('data-ds-enter') && e.animationName === 'ds-stream-in') {
      el.removeAttribute('data-ds-enter');
    }
  }, true);

  function scan(root) {
    if (!root || !root.querySelectorAll) return;
    const containers = root.matches && root.matches(REPLY_SEL) ? [root] : [];
    containers.push(...root.querySelectorAll(REPLY_SEL));
    for (const c of containers) {
      if (!known.has(c)) {
        // 第一次见到：整块登记为历史，不动画。
        markInitial(c);
        for (const child of c.children) child.dataset.dsSeen = '';
        continue;
      }
      enqueueNew(c);
    }
  }

  // 初始扫描：已有的容器只登记，不动画。
  scan(document.body);

  let raf = 0;
  const pendingRoots = new Set();
  const observer = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'childList') {
        for (const node of r.addedNodes) {
          if (node.nodeType === 1) pendingRoots.add(node);
        }
        // 在已知容器里新增子元素时，直接把容器记为需要检查
        if (r.target && r.target.nodeType === 1 && r.target.closest && r.target.closest(REPLY_SEL)) {
          pendingRoots.add(r.target.closest(REPLY_SEL));
        }
      }
    }
    if (!raf && pendingRoots.size) {
      raf = requestAnimationFrame(() => {
        raf = 0;
        for (const node of pendingRoots) {
          if (node.isConnected) scan(node);
        }
        pendingRoots.clear();
      });
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
})();
