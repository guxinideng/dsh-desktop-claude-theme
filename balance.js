const fs = require('fs');
const path = require('path');
const { ipcMain } = require('electron');

// DeepSeek account balance for the settings page. Main process only: the
// API key is read here and never sent to the renderer. Only the currency
// codes and amounts leave this file. Any failure returns { ok: false }.

const OFFICIAL_HOST = 'api.deepseek.com';
const BALANCE_URL = 'https://api.deepseek.com/user/balance';
const KEY_NAME = 'DEEPSEEK_API_KEY';

function readText(file) {
  try { return fs.readFileSync(file, 'utf8'); } catch (_) { return ''; }
}

// Reads DEEPSEEK_API_KEY from $DSH_HOME/.credentials.yaml. Handles the flat
// top-level layout and the version-1 `refs:` layout (both are plain
// `NAME: value` lines). Only the value is used; nothing is logged.
function readKey(dshHome) {
  const text = readText(path.join(dshHome, '.credentials.yaml'));
  const m = text.match(new RegExp('^\\s*' + KEY_NAME + '\\s*:\\s*(.*?)\\s*$', 'm'));
  let value = m ? m[1] : '';
  value = value.replace(/^(['"])(.*)\1$/, '$2').trim();
  return value || process.env[KEY_NAME] || '';
}

// Query only when the DeepSeek provider points at the official API. A
// baseURL on a non-official host that sits next to a "deepseek" entry in
// settings.yaml means the provider is elsewhere, so nothing is queried.
// With no such override, the built-in default (official) applies.
function pointsToOfficial(dshHome) {
  const lines = readText(path.join(dshHome, 'settings.yaml')).split('\n');
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/baseURL\s*:\s*['"]?(https?:\/\/[^\s'"},]+)/);
    if (!m) continue;
    let host = '';
    try { host = new URL(m[1]).hostname; } catch (_) { return false; }
    if (host === OFFICIAL_HOST) continue;
    const near = lines.slice(Math.max(0, i - 8), i + 9).join('\n');
    if (/deepseek/i.test(near)) return false;
  }
  return true;
}

async function fetchBalance(dshHome) {
  try {
    if (!pointsToOfficial(dshHome)) return { ok: false };
    const key = readKey(dshHome);
    if (!key) return { ok: false };
    const res = await fetch(BALANCE_URL, {
      headers: { Authorization: 'Bearer ' + key, Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { ok: false };
    const data = await res.json();
    const infos = data && Array.isArray(data.balance_infos) ? data.balance_infos : [];
    const balances = infos
      .map((info) => ({ currency: String((info && info.currency) || ''), total: String((info && info.total_balance) ?? '') }))
      .filter((b) => b.currency && b.total !== '');
    if (balances.length === 0) return { ok: false };
    return { ok: true, balances };
  } catch (_) {
    return { ok: false };
  }
}

function registerBalance({ isDshSender, dshHome }) {
  ipcMain.handle('dsh-desktop:balance', async (event) => {
    if (!isDshSender(event)) return { ok: false };
    return fetchBalance(dshHome);
  });
}

module.exports = { registerBalance, readKey, pointsToOfficial };
