#!/usr/bin/env node
// Carries a few things from a dsh 0.1 data directory over to dsh 0.3.
// dsh imports settings.yaml itself; it does not do these:
//   1. session titles — 0.3 reads one cache file per session, old titles sit in
//      one aggregate file, so cold sessions all showed 未命名
//   2. the default model — deepseek-modlens/deepseek-v4-flash no longer exists
//   3. only the standard and creative presets remain; old sessions convert
// Safe to run repeatedly. Never overwrites a cache file that already exists.
//
// usage: node scripts/migrate-dsh-data.mjs <dshHome> <dsh-vendor/node_modules>
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const [home, modules] = process.argv.slice(2);
if (!home || !modules) {
  console.error('usage: migrate-dsh-data.mjs <dshHome> <node_modules of dsh 0.3>');
  process.exit(2);
}
const read = (p) => fs.readFileSync(p, 'utf8');
const exists = (p) => fs.existsSync(p);

// ── 1. session titles ────────────────────────────────────────────────────
function seedTitles() {
  const aggregate = path.join(home, 'storages', 'session_projcache.json');
  if (!exists(aggregate)) return 0;
  const dir = path.join(home, 'storages', 'session_projcache', 'sessions');
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  let added = 0;
  for (const [id, record] of Object.entries(JSON.parse(read(aggregate)).tables?.sessions ?? {})) {
    const title = record.rows?.title;
    if (!title?.val || !/^[\w-]+$/.test(id)) continue;
    const file = path.join(dir, `${id}.json`);
    if (exists(file)) continue;
    const body = { version: 7, record: { identity: record.identity, rows: { title } } };
    fs.writeFileSync(file, JSON.stringify(body, null, 2), { mode: 0o600 });
    added++;
  }
  return added;
}

// ── 2. default model ─────────────────────────────────────────────────────
const patchFile = path.join(home, 'profiles', 'web', 'cordis.patch.yml');

function fixDefaultModel() {
  let changed = 0;
  for (const file of [path.join(home, 'settings.yaml'), patchFile]) {
    if (!exists(file)) continue;
    const before = read(file);
    const after = before.replace(
      /provider: deepseek-modlens(\r?\n\s+)model: deepseek-v4-flash\b/g,
      'provider: deepseek-official$1model: deepseek-flash'
    );
    if (after !== before) {
      fs.writeFileSync(file, after);
      changed++;
    }
  }
  return changed;
}

// ── 3. only the standard and creative presets remain ─────────────────────
// Asked for on 2026-12-23. A session records its preset and 0.3 will not let
// one with an unknown preset choose a model or continue, so old sessions are
// converted to standard first, then the other presets are switched off.
// Only the header changes: it is its own zstd frame, the conversation frames
// after it are copied byte for byte. Originals go to backups/preset-convert-*.
const KEPT = new Set(['standard', 'cordis']);
const DISABLED = ['preset-chat', 'preset-ptc', 'preset-minimal'];
const ZSTD_MAGIC = Buffer.from([0x28, 0xb5, 0x2f, 0xfd]);
const stamp = new Date().toISOString().replace(/[:.]/g, '-');

function splitHeader(bytes) {
  if (!bytes.subarray(0, 4).equals(ZSTD_MAGIC)) return null;
  for (let from = 4; ; ) {
    const next = bytes.indexOf(ZSTD_MAGIC, from);
    const end = next < 0 ? bytes.length : next;
    try {
      return { text: zlib.zstdDecompressSync(bytes.subarray(0, end)).toString('utf8'), rest: bytes.subarray(end) };
    } catch (err) {
      if (next < 0) return null; // the magic bytes can occur inside a frame
      from = next + 4;
    }
  }
}

function replaceFile(file, data) {
  const { mode, atime, mtime } = fs.statSync(file);
  const backup = path.join(home, 'backups', `preset-convert-${stamp}`, path.relative(home, file));
  fs.mkdirSync(path.dirname(backup), { recursive: true, mode: 0o700 });
  fs.copyFileSync(file, backup, fs.constants.COPYFILE_EXCL);
  fs.writeFileSync(file + '.tmp', data, { mode: mode & 0o777 });
  fs.renameSync(file + '.tmp', file);
  fs.utimesSync(file, atime, mtime);
}

function convertSessions() {
  const root = path.join(home, 'sessions');
  if (!exists(root)) return 0;
  let changed = 0;
  for (const rel of fs.readdirSync(root, { recursive: true })) {
    if (!/(^|[\\/])session(\.v\d+)?\.jsonl\.zstd$/.test(rel)) continue;
    const file = path.join(root, rel);
    const part = splitHeader(fs.readFileSync(file));
    // the header frame is exactly one line; anything else is left alone
    if (!part || part.text.indexOf('\n') !== part.text.length - 1) {
      console.warn(`跳过（文件头读不懂）: ${rel}`);
      continue;
    }
    const header = JSON.parse(part.text);
    if (header.type !== 'session' || !header.agentPreset || KEPT.has(header.agentPreset)) continue;
    header.agentPreset = 'standard';
    const frame = zlib.zstdCompressSync(Buffer.from(JSON.stringify(header) + '\n'), {
      params: { [zlib.constants.ZSTD_c_checksumFlag]: 1 },
    });
    replaceFile(file, Buffer.concat([frame, part.rest]));
    changed++;
  }
  return changed;
}

// The list reads the preset from these caches without opening the session.
function convertCaches() {
  const dir = path.join(home, 'storages', 'session_projcache', 'sessions');
  if (!exists(dir)) return;
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.json')) continue;
    const file = path.join(dir, name);
    const body = JSON.parse(read(file));
    const preset = body.record?.rows?.agentPreset;
    if (!preset?.val || KEPT.has(preset.val)) continue;
    preset.val = 'standard';
    replaceFile(file, JSON.stringify(body, null, 2));
  }
}

function retirePresets() {
  const settings = path.join(home, 'settings.yaml');
  if (exists(settings)) {
    const before = read(settings);
    const after = before.replace(/^([ \t]+)default: (zh-thinking|chat|ptc|minimal)[ \t]*$/m, '$1default: standard');
    if (after !== before) fs.writeFileSync(settings, after);
  }
  if (!exists(patchFile)) return 0;
  const before = read(patchFile);
  // Top-level list items, each starting with "- " in the first column.
  let after = before
    .replace(/^# (中文思考预设|旧会话用的预设|只保留标准和创造).*\r?\n/gm, '')
    .split(/^(?=- )/m)
    .filter((item) => !(item.startsWith('- insert:') && /^ {4}- id: preset-zh-thinking$/m.test(item)))
    .filter((item) => !(item.startsWith('- id: agent-preset-registry') && /default: (zh-thinking|chat|ptc|minimal)\b/.test(item)))
    .filter((item) => !DISABLED.some((id) => item.startsWith(`- id: ${id}\n`)))
    .join('')
    .trimEnd();
  after += '\n\n# 只保留标准和创造两个模式\n' + DISABLED.map((id) => `- id: ${id}\n  disabled: true\n`).join('');
  if (after === before) return 0;
  fs.writeFileSync(patchFile, after);
  return 1;
}

console.log(`会话标题：补回 ${seedTitles()} 个`);
console.log(`默认模型：改了 ${fixDefaultModel()} 个文件`);
console.log(`旧会话转为标准模式：${convertSessions()} 个文件`);
convertCaches();
console.log(`模式列表：改了 ${retirePresets()} 个配置文件`);
