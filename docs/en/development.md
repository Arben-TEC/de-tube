# Development

This page describes how De-Tube is built, where each piece lives and the rules that keep it safe.

## Setup

Follow [Installation](installation.md#build-from-source) to install Node.js, Rust (MSVC) and Visual Studio Build Tools, then:

```powershell
git clone https://github.com/Arben-TEC/de-tube.git
cd de-tube
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Tauri dev build with hot reload of the Rust host |
| `npm run build` | Release build plus NSIS installer |
| `npm run tauri -- <args>` | Raw Tauri CLI |

## Layout

```text
.
├── src/
│   ├── index.html          cover markup
│   ├── styles.css          cover styles (no framework)
│   ├── main.js             cover logic: open/quit, PayPal link
│   └── adblock.js          script injected into YouTube before page JS
├── src-tauri/
│   ├── src/lib.rs          windows, commands, WebView2 flags
│   ├── src/main.rs         binary entry point
│   ├── tauri.conf.json     product metadata, CSP, bundle settings
│   ├── capabilities/       IPC permissions for the cover window
│   ├── icons/              app icons (generated)
│   └── Cargo.toml          Rust dependencies and release profile
├── docs/                   bilingual documentation
├── tools/                  local CDP/QA scripts (not shipped)
└── package.json            frontend scripts and Tauri CLI
```

## Architecture

### Two windows

1. **`main`** — the cover. It loads `src/index.html` through Tauri's `frontendDist` and has IPC access, limited by `capabilities/default.json` to core window actions.
2. **`youtube`** — a `WebviewWindowBuilder` pointed at `https://www.youtube.com/`. It uses:
   - a dedicated WebView2 data directory (`%LOCALAPPDATA%\com.debloat.detube\youtube`);
   - a Chrome user agent so Google treats it as a desktop browser;
   - `initialization_script(ADBLOCK_SCRIPT)`, which runs before YouTube's JavaScript on every navigation;
   - navigation restricted to `http`, `https`, `about`, `data` and `blob` schemes;
   - `on_new_window(Allow)` so Google pop-ups stay in the WebView;
   - WebView2 flags that enable autoplay and disable background throttling.

Closing the `youtube` window hides it and shows the cover again; the app keeps running until the cover is closed or **Salir** is pressed.

### Commands

| Command | Input | Behavior |
| --- | --- | --- |
| `open_youtube` | — | Focuses an existing YouTube window or creates it; hides the cover |
| `open_support` | `url` | Parses the URL, checks the host against a PayPal allowlist, opens it with `rundll32`/`xdg-open` |

Only these two commands are registered. They are declared in the Tauri app manifest (`build.rs`), so they are not globally callable: `capabilities/default.json` grants them to the `main` window only. There is no filesystem, shell or HTTP plugin.

### Ad-block script

`src/adblock.js` is included at compile time with `include_str!`. It runs in the YouTube page context and:

1. intercepts `window.ytInitialPlayerResponse` to delete `adPlacements`, `playerAds` and `adSlots`;
2. wraps `fetch` and `XMLHttpRequest` to clean `/youtubei/v1/player` JSON and return empty responses for ad endpoints;
3. injects a `<style>` element that hides ad renderers and player ad UI;
4. polls every 100 ms: when an ad is detected it mutes, sets `playbackRate = 16`, seeks near the end, clicks skip/close buttons and removes ad-blocker enforcement dialogs; afterwards it restores mute/rate and forces the main video to play.

Statistics are kept in `window.__DETUBE_STATS__` for debugging only. Nothing is sent over the network.

## Debugging

Remote debugging is **compile-time gated**:

```rust
if cfg!(debug_assertions) && std::env::var("DETUBE_CDP").is_ok() {
    args.push_str(" --remote-debugging-port=9222");
}
```

```powershell
$env:DETUBE_CDP = "1"
npm run dev
node tools/cdp-inspect.mjs
```

Release builds ignore the variable, so the port is never exposed. The scripts in `tools/` are development helpers and are not bundled.

Useful checks inside the page:

```js
window.__DETUBE_STATS__
document.querySelectorAll("video").length
document.getElementById("movie_player")?.className
```

## Security invariants

Do not merge a change that breaks any of these:

- **No arbitrary external links.** `open_support` must keep validating the host against an allowlist.
- **No CDP in release.** Keep the `cfg!(debug_assertions)` guard.
- **CSP stays strict.** `app.security.csp` must not be `null`; avoid adding remote script/style origins.
- **No secrets or personal data.** No tokens, emails, private paths, real names or desktop screenshots in code, docs, tests or assets.
- **No new plugins without review.** Filesystem, shell, process or HTTP plugins would broaden the attack surface and need a documented reason.
- **The YouTube window stays remote.** Keep app commands listed in `AppManifest::commands` (`build.rs`) and grant them only through `capabilities` scoped to `main`. Never add a `remote` capability.
- **SmartScreen stays on.** Do not disable `msSmartScreenProtection` or similar WebView2 protections.
- **Dependencies stay audited.** Run `cargo audit` and `npm audit` before a release; document any accepted advisory in `src-tauri/.cargo/audit.toml`.

## Manual QA checklist

Run this before every release:

- [ ] `npm run build` succeeds with no warnings that affect runtime.
- [ ] The cover opens and both buttons are visible.
- [ ] <kbd>Enter</kbd> opens YouTube; <kbd>Esc</kbd> quits.
- [ ] Google sign-in completes inside the app (use a test account, never a shared one).
- [ ] A normal video plays with audio.
- [ ] A video with a pre-roll starts after the ad is skipped.
- [ ] Minimizing keeps the audio playing.
- [ ] Closing the YouTube window returns to the cover.
- [ ] **Invítame a un café** opens the system browser; other hosts are rejected.
- [ ] A release build does **not** listen on port 9222 even with `DETUBE_CDP=1`.
- [ ] `cargo audit` and `npm audit` are clean.
- [ ] No new personal data, secrets or desktop screenshots were added.

## Style

- Rust: `cargo fmt`, `cargo clippy` when available; keep `panic = "abort"` and LTO in release.
- JavaScript: vanilla ES2022, no bundler, no framework, no new dependencies unless strictly necessary.
- UI strings are Spanish; code identifiers are English. Comments may be Spanish, matching the existing code.
- Documentation changes must be made in both `docs/en/` and `docs/es/`, and in both READMEs.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `chore:`).

## Tests

There is no automated test suite yet. The ad-block script is verified manually against live YouTube, which changes frequently. Contributions that add deterministic tests (DOM fixtures, parser tests) are welcome; see [CONTRIBUTING.md](../../CONTRIBUTING.md).
