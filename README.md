[中文说明](README.zh-CN.md)

# DSH Desktop

A community desktop shell and warm-toned theme for
[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (`dsh`).

**Not an official DeepSeek product.** This is a personal reskin project: an
Electron wrapper around dsh's own web UI, with a warm cream/terracotta
theme, a font picker, a widened layout, and a few interaction tweaks
(quieter tool-call trace rows, translated trajectory-view labels). All of
it works by CSS variable overrides and DOM tweaks on top of dsh's existing
web interface — it doesn't fork or modify dsh itself.

## Download

Pre-built installers are on the [Releases page](https://github.com/guxinideng/dsh-desktop-claude-theme/releases) — macOS personal, macOS public, and Windows. See the caveats below before picking one.

## Three ways to build it

**Personal build** — you already have `@deepseek-ai/dsh` installed and
`dsh web` running:

```bash
npm install
bash native/build.sh   # the Liquid Glass 聊天 / Agent switch (needs Xcode tools)
npm run build:personal
```

Produces `dist/personal/*.dmg`. Small, since it doesn't bundle dsh.

**Public build** — for someone with nothing installed. Bundles a full,
pinned copy of `@deepseek-ai/dsh` and starts it automatically:

```bash
npm install
bash native/build.sh
npm run build:public
```

Produces `dist/public/*.dmg`. Larger (~350MB) because dsh itself is
bundled. On first launch, if nothing is already listening on
`127.0.0.1:3080`, the app spawns its own bundled dsh instance instead
(using Electron's built-in Node runtime, so a recipient doesn't need
Node.js installed either). No API key or credentials are bundled — first
launch prompts for the recipient's own DeepSeek API key, same as a plain
install of dsh would.

**Windows build** — same shell and theme, ported to run on Windows. Doesn't
bundle a fixed dsh version like the mac public build does; instead it
bundles just `npm` and fetches `@deepseek-ai/dsh@latest` for real, live, the
first time you launch it:

```bash
npm install
npm run build:windows
```

Produces `dist/windows/*.exe` (portable, no installer wizard — just run it).
Needs internet on first launch to fetch dsh; after that it reuses what it
already installed. Trades the mac public build's "works offline, tested
against one pinned dsh version" for "always current, needs internet once" —
see the pinned-version caveat below for why that's a real tradeoff, not a
strict upgrade.

Either way you get the same app; the differences are whether dsh comes
along for the ride, and whether it's a version this theme has actually been
checked against.

## Running it without building

```bash
npm install
npm start
```

Requires `dsh web` already running at `127.0.0.1:3080`. With dsh 0.3 the window
first shows a "Connect to this Host" page: paste the tokenized URL that `dsh web`
printed. The builds that start dsh themselves do this automatically.

## Status / caveats

- **macOS: Apple Silicon only.** Windows: x64 only. No Intel Mac or ARM
  Windows builds.
- **Unsigned.** None of the three builds are code-signed or notarized (no
  Apple Developer account or Windows code-signing certificate behind this
  project), so macOS Gatekeeper will call it unidentified on first open —
  right-click → Open once to get past that. Windows SmartScreen will
  likely show a similar "unknown publisher" warning.
- **The mac public build is pinned to dsh `0.3.0-rc.4`; the Windows build
  always fetches the latest.** This app's theme works by targeting dsh's
  own CSS class names, which are build-hashed and can change on any dsh
  release. Pinning (mac) means it's tested against a known-good version but
  won't get dsh's own updates automatically; always-latest (Windows) stays
  current but can drift out of sync with this theme's selectors without
  warning if dsh ships a frontend change. See `scripts/vendor-dsh.sh` if
  you want to bump the mac build's pinned version yourself, but re-check
  the theme after doing so.
- **The Windows build hasn't been run on an actual Windows machine by the
  people building this project** — it's cross-built from macOS and
  verified statically (package contents, PE resources, icon embedding),
  not launch-tested. Please open an issue if something's broken.
- The visual choices here (colors, fonts, layout width) are one person's
  taste, hardcoded. If you want something different, `theme.css` and
  `font-picker.js` are where to start.

## Security notes (phone remote access / `remote-gateway.js`)

dsh can run commands on your machine, so **whoever holds the gateway token can run commands on it**.

- Keep `GATEWAY_TOKEN` in the launchd plist or the process environment only. **Never put it in docs, READMEs, chat logs, screenshots, or any example URL** (docs use the `<GATEWAY_TOKEN>` placeholder). A `?token=` in a URL ends up in browser history, share sheets and proxy logs.
- Use a strong random value, e.g. `openssl rand -hex 32` (plain hex: nothing to URL-escape, and compatible with the nginx `[a-f0-9]+` cookie cache-key map in `deploy/vps/`). Avoid base64 (`+ / =` get mangled inside `?token=`).
- Open `https://your-domain/?token=<GATEWAY_TOKEN>` once; the gateway swaps it for an HttpOnly cookie and redirects to the same URL without the token. Existing bookmarks / home-screen icons keep working. After a rotation, old bookmarks and cookies stop working until opened once with the new token.
- With no `GATEWAY_TOKEN` set, the gateway only serves requests from the local machine and refuses anything arriving through a tunnel/proxy.
- 20 failed auth attempts from one address within 5 minutes blocks it for 15 minutes. Check script: `node scripts/test-gateway-auth.mjs`.
- If a token ever shows up anywhere public or shared (git history included), treat it as leaked: **rotate it**, don't just delete the file. Everything under `deploy/` uses placeholders for token / IP / SSH port; real values live only on your machine.

## License

The code in this repository is MIT-licensed — see `LICENSE`. It bundles
DeepSeek Harness (MIT) in the public build; see `NOTICE.md` for full attribution.
