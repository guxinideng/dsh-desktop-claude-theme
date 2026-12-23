#!/usr/bin/env bash
# 撤销 upgrade-install.sh。升级后新聊的会话不会丢，会留在改名后的目录里。
# usage: upgrade-rollback.sh <备份目录>
set -euo pipefail
BACKUP="$1"
DSH_HOME="${DSH_HOME:-$HOME/.dsh}"
APP_DATA="${APP_DATA:-$HOME/Library/Application Support/dsh-desktop-claude-theme}"
APP="/Applications/DSH Desktop.app"
STAMP="$(date +%Y%m%d-%H%M%S)"
[[ -d "$BACKUP/dsh-home" ]] || { echo "不是有效的备份目录: $BACKUP" >&2; exit 1; }
if [[ -z "${SKIP_APP:-}" ]] && { pgrep -f "$APP/Contents/MacOS" >/dev/null || lsof -nP -iTCP:3080 -sTCP:LISTEN >/dev/null 2>&1; }; then
  echo "请先退出 DSH Desktop 再回退。" >&2
  exit 1
fi

mv "$DSH_HOME" "$DSH_HOME.after-0.3-$STAMP"
cp -Rp "$BACKUP/dsh-home" "$DSH_HOME"
if [[ -d "$BACKUP/dsh-vendor" ]]; then
  [[ -d "$APP_DATA/dsh-vendor" ]] && mv "$APP_DATA/dsh-vendor" "$BACKUP/dsh-vendor-0.3-$STAMP"
  cp -Rp "$BACKUP/dsh-vendor" "$APP_DATA/dsh-vendor"
fi
if [[ -z "${SKIP_APP:-}" && -d "$BACKUP/DSH Desktop.app" ]]; then
  [[ -d "$APP" ]] && mv "$APP" "$BACKUP/DSH Desktop-0.3-$STAMP.app"
  ditto "$BACKUP/DSH Desktop.app" "$APP"
fi
echo "已回退。升级后的数据留在 $DSH_HOME.after-0.3-$STAMP"
