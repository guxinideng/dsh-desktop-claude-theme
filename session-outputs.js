// What a session produced, read from its own log: the files it wrote or edited
// and the agents it sent out. Read-only; used by the info view.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const WRITE_TOOLS = new Set(['write', 'edit']);
const cache = new Map(); // log file -> { mtimeMs, events }

// session id -> directory, under sessions/<workspace>/<id>
function sessionDir(dshHome, id) {
  const root = path.join(dshHome, 'sessions');
  for (const group of fs.readdirSync(root)) {
    const dir = path.join(root, group, id);
    if (fs.existsSync(dir)) return dir;
  }
  return null;
}

function readLog(dir) {
  const file = ['session.v4.jsonl.zstd', 'session.jsonl.zstd']
    .map((n) => path.join(dir, n))
    .find((f) => fs.existsSync(f));
  if (!file) return [];
  const { mtimeMs } = fs.statSync(file);
  const hit = cache.get(file);
  if (hit && hit.mtimeMs === mtimeMs) return hit.events;
  let text;
  try {
    text = zlib.zstdDecompressSync(fs.readFileSync(file)).toString('utf8');
  } catch {
    return hit ? hit.events : []; // a frame is still being written
  }
  const events = [];
  for (const line of text.split('\n')) {
    if (line.startsWith('{"type":"tool/result"')) {
      // only which call has returned; the output itself can be huge
      const m = /"(?:toolCallId|callId|tool_call_id)":"([^"]+)"/.exec(line);
      if (m) events.push({ type: 'tool/result', data: { callId: m[1] } });
      continue;
    }
    // only the lines this module reads are worth parsing
    if (!/^\{"type":"(session|tool\/call|subagent\/catalog|turn\/start|turn\/end|job\/registered|job\/settled|user\/message|assistant\/message)"/.test(line)) continue;
    try { events.push(JSON.parse(line)); } catch { /* torn last line */ }
  }
  cache.set(file, { mtimeMs, events });
  return events;
}

function writtenPaths(call) {
  let args;
  try { args = JSON.parse(call.arguments); } catch { return []; }
  if (WRITE_TOOLS.has(call.name)) return typeof args.file_path === 'string' ? [args.file_path] : [];
  if (call.name !== 'apply_patch') return [];
  const patch = Object.values(args).find((v) => typeof v === 'string') || '';
  return [...patch.matchAll(/^\*\*\* (?:Add|Update) File: (.+)$/gm)].map((m) => m[1].trim());
}

function sessionOutputs(dshHome, id) {
  if (typeof id !== 'string' || !/^[\w-]+$/.test(id)) return { files: [], agents: [], jobs: [] };
  const dir = sessionDir(dshHome, id);
  if (!dir) return { files: [], agents: [], jobs: [] };
  const events = readLog(dir);
  const cwd = events.find((e) => e.type === 'session')?.cwd || '';
  const files = new Map(); // newest last
  const agents = new Map();
  const jobs = new Map();
  const calls = new Map(); // tool call -> what the model says it is for
  const jobOfCall = new Map();
  for (const e of events) {
    // commands only: sub-agents are listed on their own
    if ((e.type === 'job/registered' || e.type === 'job/settled') && e.data.kind === 'bash') {
const settled = e.type === 'job/settled';
      const ok = !settled || e.data.exitCode === undefined || e.data.exitCode === 0;
      const callId = e.data.toolCall?.callId;
      const old = jobs.get(e.data.jobId);
      const j = old || { id: String(e.data.jobId), label: String(e.data.label).slice(0, 2000), title: calls.get(callId) || '', background: false };
      j.status = !settled ? 'running' : ok ? e.data.status : 'failed';
      jobs.set(e.data.jobId, j);
      if (settled) jobOfCall.delete(callId);
      else if (callId) jobOfCall.set(callId, j);
    }
    // dsh registers every command as a job. One is in the background when its
    // call returned to the model while the command was still going.
    if (e.type === 'tool/result' && jobOfCall.has(e.data.callId)) jobOfCall.get(e.data.callId).background = true;
    if (e.type === 'tool/call') {
      if (e.data.name === 'bash') {
        try { calls.set(e.data.callId, String(JSON.parse(e.data.arguments).description || '').slice(0, 200)); } catch { /* no title */ }
      }
      for (const p of writtenPaths(e.data)) {
        const full = path.resolve(cwd, p);
        files.delete(full);
        files.set(full, { path: full, name: path.basename(full) });
      }
    } else if (e.type === 'subagent/catalog') {
      agents.set(e.data.childId, { id: e.data.childId, label: e.data.label || e.data.name });
    }
  }
  for (const agent of agents.values()) {
    const child = sessionDir(dshHome, agent.id) || sessionDir(dshHome, `session-${agent.id}`);
    const last = child ? readLog(child).filter((e) => e.type === 'turn/start' || e.type === 'turn/end').pop() : null;
    agent.running = !!last && last.type === 'turn/start';
  }
  return {
    files: [...files.values()].reverse().filter((f) => fs.existsSync(f.path)),
    agents: [...agents.values()],
    jobs: [...jobs.values()].reverse().slice(0, 50),
  };
}

// The conversation as plain text (what was said, no reasoning or tool output),
// newest kept, for a side chat to use as background.
function chatText(dshHome, id, limit = 24000) {
  if (typeof id !== 'string' || !/^[\w-]+$/.test(id)) return '';
  const dir = sessionDir(dshHome, id);
  if (!dir) return '';
  const parts = [];
  for (const e of readLog(dir)) {
    const content = e.type === 'user/message' ? e.data.content : e.type === 'assistant/message' ? e.data.message?.content : null;
    if (!Array.isArray(content)) continue;
    const text = content.filter((c) => c.type === 'text').map((c) => c.text).join('').trim();
    if (text) parts.push(`${e.type === 'user/message' ? '用户' : '助手'}：${text}`);
  }
  return parts.join('\n\n').slice(-limit);
}

module.exports = { sessionOutputs, chatText };
