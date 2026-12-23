#!/usr/bin/env bash
# 正式升级。确认试用没问题之后再运行。会做：完整备份 → 换内置 dsh →
# 升级插件和数据 → 打包 → 替换 /Applications 里的应用。
# 回退用 scripts/upgrade-rollback.sh <备份目录>。
#
# 演练时可以用 DSH_HOME / APP_DATA 指向副本，并加 SKIP_APP=1 跳过打包安装。
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DSH_HOME="${DSH_HOME:-$HOME/.dsh}"
APP_DATA="${APP_DATA:-$HOME/Library/Application Support/dsh-desktop-claude-theme}"
APP="/Applications/DSH Desktop.app"
BACKUP="${BACKUP:-$HOME/.dsh-before-0.3-$(date +%Y%m%d-%H%M%S)}"

if [[ -z "${SKIP_APP:-}" ]]; then
  if pgrep -f "$APP/Contents/MacOS" >/dev/null || lsof -nP -iTCP:3080 -sTCP:LISTEN >/dev/null 2>&1; then
    echo "请先退出 DSH Desktop（以及任何占用 3080 端口的 dsh），再运行。" >&2
    exit 1
  fi
  # Build first: if this fails, nothing has been changed yet.
  # --dir: only the .app is installed below, a disk image is not needed for that.
  (cd "$ROOT" && npm run build:personal -- --dir)
fi
[[ -f "$ROOT/dsh-vendor/node_modules/@deepseek-ai/dsh/lib/bin.js" ]] || { echo "缺少 dsh-vendor，先运行 npm run vendor-dsh" >&2; exit 1; }
[[ ! -e "$BACKUP" ]] || { echo "备份目录已存在: $BACKUP" >&2; exit 1; }

echo "备份到 $BACKUP"
mkdir -m 700 "$BACKUP"
cp -Rp "$DSH_HOME" "$BACKUP/dsh-home"
echo "出错时回退：bash \"$ROOT/scripts/upgrade-rollback.sh\" \"$BACKUP\""

mkdir -p "$APP_DATA"
[[ -d "$APP_DATA/dsh-vendor" ]] && mv "$APP_DATA/dsh-vendor" "$BACKUP/dsh-vendor"
cp -Rp "$ROOT/dsh-vendor" "$APP_DATA/dsh-vendor"

bash "$ROOT/scripts/prepare-dsh-data.sh" "$DSH_HOME"

if [[ -z "${SKIP_APP:-}" ]]; then
  [[ -d "$APP" ]] && mv "$APP" "$BACKUP/DSH Desktop.app"
  ditto "$ROOT/dist/personal/mac-arm64/DSH Desktop.app" "$APP"
fi
GLOBAL_DSH="$(command -v dsh >/dev/null && dsh --version 2>/dev/null || true)"
case "$GLOBAL_DSH" in
  0.1.*|0.2.*) echo "注意：终端里的全局 dsh 还是 $GLOBAL_DSH，读不了升级后的数据。要在终端用 dsh，先 npm install -g @deepseek-ai/dsh@0.3.0-rc.4" ;;
esac
echo "完成。备份在 $BACKUP（确认稳定后可自行删除，里面含密钥文件）。"
