<p align="center">
  <img src="src-tauri/icons/128x128.png" width="96" alt="De-Tube icon" />
</p>

<h1 align="center">De-Tube</h1>

<p align="center">
  <strong>YouTube, without the ads. Your account, your history, your player.</strong><br />
  <a href="README.es.md">Español</a> ·
  <a href="PRESENTATION.md">Showcase</a> ·
  <a href="docs/README.md">Documentation</a> ·
  <a href="SECURITY.md">Security</a> ·
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

<p align="center">
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-yellow.svg" />
  <img alt="Platform: Windows" src="https://img.shields.io/badge/platform-Windows-0078D6.svg" />
  <img alt="Platform: Android" src="https://img.shields.io/badge/platform-Android-3DDC84.svg" />
  <img alt="Tauri 2" src="https://img.shields.io/badge/Tauri-2-24C8DB.svg" />
  <img alt="Rust" src="https://img.shields.io/badge/Rust-stable-000000.svg" />
</p>

![De-Tube cover](docs/assets/cover.png)

**De-Tube** opens the real YouTube interface with your own Google account: a Windows desktop app built on WebView2 and an Android APK that runs `m.youtube.com` in a WebView. It blocks ads on the client, skips ad breaks automatically, and keeps playback running when you minimize the window.

> [!IMPORTANT]
> De-Tube is an independent personal project. It is **not affiliated with, endorsed by, or sponsored by Google or YouTube**. Client-side ad blocking may conflict with YouTube's Terms of Service in your country. Use it at your own risk, only with content you are allowed to watch, and respect local law.

## Features

- **The real YouTube UI** — sign in with Google and keep your subscriptions, history, playlists, liked videos and recommendations.
- **Ad blocking at several layers** — removes ad slots from the player response, filters `youtubei` ad endpoints, hides feed/player ad elements and skips or accelerates ad breaks.
- **Automatic resume** — mutes only during the ad, then restores volume, speed and playback state and resumes the main video.
- **Background playback** — timer throttling is disabled so audio keeps playing while the window is minimized.
- **Fullscreen and Google pop-ups** — fullscreen, theater mode and sign-in windows stay inside the app.
- **Android APK** — opens YouTube directly, with native fullscreen that rotates to landscape, and a pinch that scales only the video, without extra overlay buttons.
- **Persistent session** — the Google session survives restarts in a local WebView2 profile.
- **No telemetry** — no analytics, no accounts, no backend. Traffic goes to YouTube/Google and, only if you click it, PayPal.
- **Hardened by default** — strict CSP, external links limited to an allowlist, remote debugging disabled in release builds.

## Requirements

| | |
| --- | --- |
| OS | Windows 10 or 11, x64 · Android 7.0+ (arm64) |
| WebView2 | Evergreen runtime (included in Windows 11; the installer can bootstrap it) |
| Disk | ~10 MB (Windows) · ~6 MB (Android APK) |
| Build only | Node.js 20+, Rust stable, Visual Studio 2022 Build Tools with the C++ workload |

## Installation

### Windows installer (recommended)

1. Download `De-Tube_0.1.0_x64-setup.exe` from **Releases** (the latest release bundles both downloads).
2. Run it. It installs per user and does not require administrator rights.
3. The binary is not code-signed yet, so SmartScreen may show *Windows protected your PC*. Choose **More info → Run anyway** only if you downloaded it from this repository.

### Android APK

1. Download `detube-0.1.1-arm64-release.apk` from **Releases** (the latest release bundles both downloads).
2. Open it on the phone and allow installing from this source when Android asks.
3. The APK targets arm64 phones and opens YouTube directly. It is signed with a debug key, so Play Protect may warn: install it only if you downloaded it from this repository.

Full Android build, signing and emulator instructions: **[Android APK](docs/en/android.md)**.

### Build from source

```powershell
git clone https://github.com/Arben-TEC/de-tube.git
cd de-tube
npm install
npm run dev      # development
npm run build    # release build + NSIS installer
```

Artifacts:

- `src-tauri/target/release/detube.exe`
- `src-tauri/target/release/bundle/nsis/De-Tube_0.1.0_x64-setup.exe`

Full prerequisites and step-by-step instructions: **[Installation](docs/en/installation.md)**.

## Usage

1. Open De-Tube.
2. Press **Abrir YouTube** (or <kbd>Enter</kbd>).
3. Sign in with your Google account. Complete 2FA inside the app window.
4. Watch as usual. Ads are blocked and skipped; closing the YouTube window returns to the cover.

On Android the APK skips the cover and opens YouTube directly; use the system back gesture to leave fullscreen.

| Shortcut | Action |
| --- | --- |
| <kbd>Enter</kbd> | Open YouTube |
| <kbd>Esc</kbd> | Quit |

Your session lives in `%LOCALAPPDATA%\com.debloat.detube\youtube`. Delete that folder to sign out and reset the WebView profile.

More: **[Getting started](docs/en/getting-started.md)** · **[Examples](docs/en/examples.md)** · **[Troubleshooting](docs/en/troubleshooting.md)**.

## How it works

Tauri 2 and Rust host a WebView2 window pointed at `https://www.youtube.com/`. An initialization script runs before YouTube's own JavaScript and:

1. strips `adPlacements`, `playerAds` and `adSlots` from `ytInitialPlayerResponse`;
2. wraps `fetch` and `XMLHttpRequest` to clean `/youtubei/v1/player` responses and short-circuit ad endpoints;
3. injects CSS that hides ad renderers and player ad UI;
4. every 100 ms detects ad playback, mutes it, speeds it up to 16×, seeks to the end, clicks skip/close buttons, and then restores the previous state and resumes the video.

The cover is plain HTML/CSS/JS. The Rust side exposes only two commands, `open_youtube` and `open_support` (allowlisted to PayPal), and grants them only to the local cover window. See **[Development](docs/en/development.md)** for the architecture.

## Configuration

De-Tube has no config file and needs no API keys, tokens or `.env` file in production. Development-only switches are documented in [`.env.example`](.env.example); `DETUBE_CDP=1` enables the Chrome DevTools Protocol on port `9222` **only in debug builds**.

## Project structure

```text
src/                 cover (HTML/CSS/JS) and the injected ad-block script
src-tauri/           Rust host, Tauri config, icons and capabilities
docs/                bilingual documentation (English / Español)
tools/               local CDP and QA scripts (development only)
```

## Roadmap

- [ ] English UI and in-app language switch
- [ ] Tray icon and mini-player
- [ ] Signed Windows builds and automatic updates
- [ ] Automated tests for the ad-block script
- [ ] Android APK distributed outside the Play Store

## Contributing

Issues and pull requests are welcome. Read **[CONTRIBUTING.md](CONTRIBUTING.md)** first. For security reports, use **[SECURITY.md](SECURITY.md)** — please do not open a public issue for a vulnerability.

## Credits

Built and maintained by **[Arben-TEC](https://github.com/Arben-TEC)**.

## License

[MIT](LICENSE) © 2026 Arben-TEC.

YouTube and Google are trademarks of Google LLC. This project is not affiliated with them.
