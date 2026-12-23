const { ipcMain, shell, clipboard } = require('electron');
const { sessionOutputs } = require('./session-outputs');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

// Folder facts for the right-side info panel. Read-only: git is run with an
// argv array (no shell), the cwd must be an existing absolute directory, and
// only existence flags for the two instruction files are returned.

function runGit(cwd, args) {
  return new Promise((resolve) => {
    execFile('git', ['-C', cwd, ...args], { timeout: 3000, windowsHide: true }, (err, stdout) => {
      if (err) return resolve(null);
      resolve(String(stdout).trim() || null);
    });
  });
}

async function gitBranch(cwd) {
  const inside = await runGit(cwd, ['rev-parse', '--is-inside-work-tree']);
  if (inside !== 'true') return null;
  const name = await runGit(cwd, ['symbolic-ref', '--quiet', '--short', 'HEAD']);
  if (name) return name;
  // Detached HEAD: show the short SHA instead of a branch name.
  return runGit(cwd, ['rev-parse', '--short', 'HEAD']);
}

function isExistingDirectory(p) {
  try {
    return fs.statSync(p).isDirectory();
  } catch (_) {
    return false;
  }
}

// What differs from the last commit, untracked files included.
async function gitChanges(cwd) {
  const top = await runGit(cwd, ['rev-parse', '--show-toplevel']);
  if (!top) return { ok: false, error: '不是 Git 仓库' };
  const [numstat, untracked] = await Promise.all([
    runGit(top, ['-c', 'core.quotepath=off', 'diff', '--numstat', '--no-renames', 'HEAD']),
    runGit(top, ['-c', 'core.quotepath=off', 'ls-files', '--others', '--exclude-standard']),
  ]);
  const files = (numstat || '').split('\n').filter(Boolean).map((line) => {
    const [a, d, name] = line.split('\t');
    return { name, added: Number(a) || 0, deleted: Number(d) || 0, binary: a === '-' };
  });
  for (const name of (untracked || '').split('\n').filter(Boolean).slice(0, 100)) {
    let added = 0;
    let binary = true;
    try {
      const file = path.join(top, name);
      if (fs.statSync(file).size < 1024 * 1024) {
        const text = fs.readFileSync(file, 'utf8');
        binary = text.includes('\0');
        if (!binary && text) added = text.replace(/\n$/, '').split('\n').length;
      }
    } catch (_) {}
    files.push({ name, added, deleted: 0, binary });
  }
  const sum = (key) => files.reduce((n, f) => n + (f.binary ? 0 : f[key]), 0);
  return { ok: true, top, files: files.slice(0, 200), added: sum('added'), deleted: sum('deleted') };
}

// Goes into the folder. One that the system treats as a single thing (an .app,
// say) is only shown where it lies, so nothing is ever launched.
function openFolder(dir) {
  const bundle = /\.[a-z][a-z0-9]*$/i.test(dir) || fs.existsSync(path.join(dir, 'Contents'));
  if (bundle || !isExistingDirectory(dir)) shell.showItemInFolder(dir);
  else shell.openPath(dir);
}

function registerPanelInfo({ isDshSender, dshHome }) {
  ipcMain.handle('dsh-desktop:session-outputs', (event, id) => {
    if (!isDshSender(event)) return { ok: false };
    try {
      return { ok: true, ...sessionOutputs(dshHome, id) };
    } catch {
      return { ok: false };
    }
  });
  // Only shows the file in Finder, never opens it, and only one the session
  // itself wrote.
  ipcMain.handle('dsh-desktop:reveal-output', (event, id, file) => {
    if (!isDshSender(event)) return;
    if (sessionOutputs(dshHome, id).files.some((f) => f.path === file)) shell.showItemInFolder(file);
  });
  // A file named in a reply opens in the reader's own apps. Text goes to
  // Resomark, which only ever shows it; documents to the system's default app;
  // anything that could run is only shown in Finder.
  const DOCUMENTS = /\.(pdf|docx?|xlsx?|pptx?|pages|numbers|key|csv|rtf|epub|html?|png|jpe?g|gif|webp|heic|svg|tiff?|mp[34]|mov|m4a|wav)$/i;
  ipcMain.handle('dsh-desktop:open-document', async (event, file) => {
    if (!isDshSender(event) || typeof file !== 'string' || !path.isAbsolute(file) || file.includes('\0')) return false;
    let real;
    let head;
    try {
      real = fs.realpathSync(file);
      if (!fs.statSync(real).isFile()) { openFolder(real); return true; }
      const fd = fs.openSync(real, 'r');
      try {
        const buf = Buffer.alloc(8192);
        head = buf.subarray(0, fs.readSync(fd, buf, 0, buf.length, 0));
      } finally { fs.closeSync(fd); }
    } catch {
      return false; // gone or unreadable: dsh's own view says so
    }
    if (DOCUMENTS.test(real)) return (await shell.openPath(real)) === '' || (shell.showItemInFolder(real), true);
    if (head.includes(0)) { shell.showItemInFolder(real); return true; }
    const opened = process.platform === 'darwin' && await new Promise((resolve) => {
      execFile('/usr/bin/open', ['-b', 'com.resomark', real], { timeout: 8000 }, (err) => resolve(!err));
    });
    if (!opened) shell.showItemInFolder(real);
    return true;
  });
  const folderOk = (cwd) => typeof cwd === 'string' && path.isAbsolute(cwd) && !cwd.includes('\0') && isExistingDirectory(cwd);
  ipcMain.handle('dsh-desktop:reveal-folder', (event, cwd) => {
    if (isDshSender(event) && folderOk(cwd)) openFolder(cwd);
  });
  ipcMain.handle('dsh-desktop:git-changes', (event, cwd) =>
    (isDshSender(event) && folderOk(cwd) ? gitChanges(cwd) : { ok: false, error: '无法读取' }));
  ipcMain.handle('dsh-desktop:copy-text', (event, text) => {
    if (!isDshSender(event) || typeof text !== 'string') return false;
    clipboard.writeText(text.slice(0, 20000));
    return true;
  });
  ipcMain.handle('dsh-desktop:panel-info', async (event, cwd) => {
    if (!isDshSender(event)) return { ok: false, error: '无权访问' };
    if (typeof cwd !== 'string' || !path.isAbsolute(cwd) || cwd.includes('\0')) {
      return { ok: false, error: '工作文件夹无效' };
    }
    const folder = path.resolve(cwd);
    if (!isExistingDirectory(folder)) return { ok: false, error: '工作文件夹不存在' };
    const branch = await gitBranch(folder);
    return {
      ok: true,
      cwd: folder,
      folderName: path.basename(folder) || folder,
      branch,
      instructions: {
        agents: fs.existsSync(path.join(folder, 'AGENTS.md')),
        claude: fs.existsSync(path.join(folder, 'CLAUDE.md')),
      },
    };
  });
}

module.exports = { registerPanelInfo };
