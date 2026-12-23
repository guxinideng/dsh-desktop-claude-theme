#!/bin/sh
# Builds native/build/glass_switch.node (Apple silicon, macOS 26+). The old file is
# removed first: overwriting a loaded binary in place gets the running app killed.
set -e
cd "$(dirname "$0")"
NODE_INC="${NODE_INC:-$(dirname "$(dirname "$(command -v node)")")/include/node}"
[ -f "$NODE_INC/node_api.h" ] || NODE_INC=/opt/homebrew/include/node
mkdir -p build
rm -f build/glass_switch.node build/shim.o build/lens.metallib
# the Metal compiler is a separate download that a system update can drop
xcrun -sdk macosx metal -target air64-apple-macos26.0 lens.metal -o build/lens.metallib 2>/dev/null || cp lens.prebuilt.metallib build/lens.metallib
clang -c -O2 -arch arm64 -mmacosx-version-min=26.0 -I"$NODE_INC" -o build/shim.o shim.c
swiftc -emit-library -O -parse-as-library -module-name DsGlass -target arm64-apple-macos26.0 \
  -o build/glass_switch.node glass-switch.swift build/shim.o -Xlinker -undefined -Xlinker dynamic_lookup
codesign -f -s - build/glass_switch.node
