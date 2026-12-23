#!/usr/bin/env bash
# Makes a dsh 0.1 data directory usable by dsh 0.3: newer plugin versions, then
# the data migrations. Used by both the trial launcher and the real upgrade.
# usage: prepare-dsh-data.sh <dshHome>
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
HOME_DIR="$1"

# Symlinks an older dsh made into its own packages; 0.3 doesn't use them.
rm -rf "$HOME_DIR/profiles/node_modules"

(cd "$HOME_DIR/profiles/web" && pnpm add @liustack/modlens@3.28.1 @zseven-w/dsh-ios@0.1.0-rc.13)

ELECTRON_RUN_AS_NODE=1 "$ROOT/node_modules/.bin/electron" \
  "$ROOT/scripts/migrate-dsh-data.mjs" "$HOME_DIR" "$ROOT/dsh-vendor/node_modules"
