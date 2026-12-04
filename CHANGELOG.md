# Changelog

All notable changes to this project are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Bilingual project showcase (`PRESENTATION.md` / `PRESENTACION.md`) with real cover captures, the story behind the project, the "AI for good" approach and the free-apps-for-a-coffee model.
- Android APK outside the Play Store added to the roadmap.
- Pre-commit hook blocking forbidden files and high-confidence secret patterns, plus a GitHub Actions security workflow with gitleaks, `npm audit` and `cargo audit`.

## [0.1.0] - 2026-12-03

### Added

- Cover window with **Abrir YouTube** and **Salir** actions, plus Enter/Esc shortcuts.
- YouTube window backed by a persistent WebView2 profile with a desktop Chrome user agent.
- Multi-layer ad blocking: player response cleanup, `youtubei` request filtering, CSS hiding, ad acceleration/seek, skip/close clicks and enforcement-dialog removal.
- Automatic volume, speed and playback restoration after an ad, with automatic resume of the main video.
- Background playback when the window is minimized.
- Fullscreen, theater mode and Google pop-ups kept inside the app.
- PayPal support link validated against a host allowlist.
- NSIS installer for Windows x64 (per-user, no administrator required).
- Bilingual documentation (English/Spanish), security policy, contribution guide and issue/PR templates.

### Changed

- Strict Content Security Policy enabled for the cover window.
- Remote debugging (CDP) restricted to debug builds.
- WebView2 SmartScreen protection left enabled.
- `pin-project-lite` updated from 0.2.18 (yanked) to 0.2.19.

### Security

- App commands are declared in the Tauri app manifest and granted only to the local cover window; the remote YouTube window cannot invoke them.
- Full secret/PII/metadata audit before publication.
- Expanded `.gitignore` for secrets, keys, builds, logs, databases and private captures.
- Removed a desktop-capture helper that could include unrelated windows.
- Documented the only accepted advisory (`RUSTSEC-2026-0543`, unmaintained `chrono`, not built on Windows) in `src-tauri/.cargo/audit.toml`.
- `cargo audit` and `npm audit` clean at release time.

[Unreleased]: https://github.com/Arben-TEC/de-tube/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/Arben-TEC/de-tube/releases/tag/v0.1.0
