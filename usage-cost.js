(function () {
  if (window.__dshUsageCost) return;
  window.__dshUsageCost = true;

  // ---- Pricing (CNY per million tokens) -------------------------------
  // Peak: Beijing time, Mon-Fri, 09:00-12:00 and 14:00-18:00, excluding
  // statutory holidays. Judged by the reply's own time; a turn can straddle
  // the boundary, so the amount is marked as approximate.
  var PRICE = {
    off: { hit: 0.02, miss: 1, out: 4 },
    peak: { hit: 0.04, miss: 2, out: 8 },
  };
  // 2026 statutory holiday ranges (days off). Verify against the official
  // State Council notice; outside these ranges only the weekday rule applies.
  var HOLIDAY_RANGES = [
    ['2026-01-01', '2026-01-03'],
    ['2026-02-15', '2026-02-23'],
    ['2026-04-04', '2026-04-06'],
    ['2026-05-01', '2026-05-05'],
    ['2026-06-19', '2026-06-21'],
    ['2026-09-25', '2026-09-27'],
    ['2026-10-01', '2026-10-07'],
  ];
  var MODEL_RE = /deepseek[\w.-]*flash/i;

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function beijingParts(ms) {
    var d = new Date(ms + 8 * 3600 * 1000); // Beijing has no DST
    return {
      key: d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()),
      dow: d.getUTCDay(),
      hour: d.getUTCHours() + d.getUTCMinutes() / 60,
    };
  }

  function isHoliday(key) {
    return HOLIDAY_RANGES.some(function (r) { return key >= r[0] && key <= r[1]; });
  }

  function isPeak(ms) {
    var p = beijingParts(ms);
    if (isHoliday(p.key)) return false;
    if (p.dow === 0 || p.dow === 6) return false;
    return (p.hour >= 9 && p.hour < 12) || (p.hour >= 14 && p.hour < 18);
  }

  // ---- DOM helpers -----------------------------------------------------
  function ownText(el) { return (el.textContent || '').trim(); }

  function setText(el, text) {
    if (el.textContent !== text) el.textContent = text;
  }

  function tokenCount(text) {
    var digits = String(text || '').replace(/[^\d]/g, '');
    return digits === '' ? null : parseInt(digits, 10);
  }

  // ---- Turn time --------------------------------------------------------
  // The popup is portaled to <body>, so remember which turn's button opened it
  // and read that reply's own timestamp from the component that renders it.
  var lastTrigger = null;
  var stamps = new WeakMap();

  document.addEventListener('click', function (e) {
    var button = e.target.closest && e.target.closest('[data-turn-tail] button[aria-haspopup="dialog"]');
    if (button) lastTrigger = button;
  }, true);

  function replyTime(el) {
    var key = el && Object.keys(el).filter(function (k) { return k.indexOf('__reactFiber$') === 0; })[0];
    for (var fiber = key ? el[key] : null, i = 0; fiber && i < 12; fiber = fiber.return, i++) {
      var time = fiber.memoizedProps && fiber.memoizedProps.time;
      if (typeof time === 'number' && time > 1e12) return time;
    }
    return null;
  }

  // ---- Usage popup -------------------------------------------------------
  // The details list is flat: <dt>label</dt><dd>value</dd> pairs.
  var HIDDEN = ['未缓存输入', '缓存读取', '缓存写入', '输出'];

  function processUsage(list) {
    var values = {};
    var hit = null;
    var route = '';
    Array.prototype.forEach.call(list.querySelectorAll('dt:not([data-dsh-cost])'), function (dt) {
      var dd = dt.nextElementSibling;
      if (!dd) return;
      var label = ownText(dt);
      if (label === '缓存命中') hit = { dt: dt, dd: dd };
      if (label === '提供方 / 模型') route = ownText(dd);
      if (HIDDEN.indexOf(label) === -1) return;
      values[label] = tokenCount(ownText(dd));
      dt.style.display = 'none';
      dd.style.display = 'none';
    });

    if (!MODEL_RE.test(route) || list.querySelector('[data-dsh-cost]')) return;
    var uncached = values['未缓存输入'], output = values['输出'], read = values['缓存读取'] || 0;
    if (uncached == null || output == null) return;

    if (!stamps.has(list)) stamps.set(list, replyTime(lastTrigger));
    var stamp = stamps.get(list);
    var price = stamp !== null && isPeak(stamp) ? PRICE.peak : PRICE.off;
    var cost = (uncached * price.miss + read * price.hit + output * price.out) / 1e6;

    var anchor = hit ? hit.dd : list.lastElementChild;
    var dt = document.createElement('dt');
    var dd = document.createElement('dd');
    if (hit) { dt.className = hit.dt.className; dd.className = hit.dd.className; }
    dt.setAttribute('data-dsh-cost', '');
    dd.setAttribute('data-dsh-cost', '');
    dt.textContent = '花费';
    dd.textContent = '约 ¥' + cost.toFixed(cost < 0.1 ? 4 : 3) + (stamp === null ? '（按非高峰价）' : '');
    anchor.after(dt, dd);
  }

  function scanUsage() {
    document.querySelectorAll('dl[data-turn-usage-details]').forEach(processUsage);
  }

  // ---- Settings: DeepSeek API balance ------------------------------------
  var SYMBOL = { CNY: '¥', USD: '$' };

  function scanBalance() {
    var candidates = Array.prototype.filter.call(document.querySelectorAll('body *'), function (el) {
      return el.dataset.dshBal == null && ownText(el) === 'DeepSeek API' &&
        !Array.prototype.some.call(el.children, function (c) { return ownText(c) === 'DeepSeek API'; });
    });
    var anchor = candidates[0];
    if (!anchor || !window.dshDesktop || typeof window.dshDesktop.balance !== 'function') return;
    anchor.dataset.dshBal = '1';

    var badge = document.createElement('span');
    badge.className = 'ds-balance-badge';
    badge.style.cssText = 'display:inline-block;margin-left:8px;font-size:12px;opacity:.6;white-space:nowrap;font-variant-numeric:tabular-nums;';
    anchor.insertAdjacentElement('afterend', badge);

    window.dshDesktop.balance().then(function (res) {
      if (!res || !res.ok || !Array.isArray(res.balances) || !res.balances.length) {
        badge.remove();
        return;
      }
      var parts = res.balances.map(function (b) {
        var n = Number(b.total);
        if (!isFinite(n)) return null;
        return (SYMBOL[b.currency] || b.currency + ' ') + n.toFixed(2);
      }).filter(Boolean);
      if (!parts.length) { badge.remove(); return; }
      badge.textContent = '余额 ' + parts.join(' · ');
    }, function () {
      badge.remove();
    });
  }

  // ---- Run on DOM changes ------------------------------------------------
  var pending = null;
  function run() {
    pending = null;
    try { scanUsage(); } catch (e) { /* keep the page usable */ }
    try { scanBalance(); } catch (e) { /* keep the page usable */ }
  }
  function schedule() {
    if (pending) return;
    pending = setTimeout(run, 30);
  }

  new MutationObserver(schedule).observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
  });
  schedule();
})();
