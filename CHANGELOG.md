# Changelog

All notable changes to this project are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.1] - 2026-12-09

### Added

- Bilingual project showcase (`PRESENTATION.md` / `PRESENTACION.md`) with real cover captures, the story behind the project, the "AI for good" approach and the free-apps-for-a-coffee model.
- Android APK outside the Play Store added to the roadmap.
- Pre-commit hook blocking forbidden files and high-confidence secret patterns, plus a GitHub Actions security workflow with gitleaks, `npm audit` and `cargo audit`.
- Android build tooling: `npm run android:setup` re-applies the native fullscreen and edge-to-edge code and Gradle tweaks after `gen/` is regenerated, plus a bilingual Android guide covering build, signing and emulators.
- Native Android fullscreen that fills the screen, rotates to landscape and restores the previous orientation on exit.
- Android fullscreen pinch-to-fill that scales only the video layer (like the native YouTube app), keeping the seek bar and player controls in place; snap between fit and fill, with extra zoom for detail.
- On Android the app now opens straight on `https://m.youtube.com/`, without the local cover, exactly like the native YouTube app.
- The Android launcher icon now uses the same De-Tube artwork as the Windows `.exe`.

### Changed

- On Android, back navigation now relies only on the system back gesture and the player's own controls; the custom header and fullscreen back buttons were removed.
- Ad blocking no longer clones and rewrites every `/youtubei/v1/player` response; mid-roll ads are still skipped by the player tick. This removes the main load-time cost on Android.
- The ad-block loop now coalesces DOM mutations, uses cheap player-local selectors and only scans the enforcement dialog every 2 seconds. The feed cleanup runs every 5 seconds.
- Mid-roll ads are only seeked to their end when their duration is known to be shorter than the main video; otherwise they are played at 16x and skipped, so seeking forward can never eat part of the real video.
- The Android release APK is signed with the debug key so it can be installed by hand outside Play Store.

### Fixed

- Android content no longer draws under the status bar, navigation bar or camera cutout: system-bar insets are applied as margins to the WebView, so both the local cover and `m.youtube.com` respect the safe area and the internal viewport really shrinks.
- Video changes on `m.youtube.com` are detected from the URL because `yt-navigate-start` is not emitted there; the previous duration and ad state are cleared so seeking forward cannot swallow real content.
- Android fullscreen is no longer rejected: `onShowCustomView`/`onHideCustomView` now mount the player over the app and hide the system bars.
- The fullscreen player now uses a real `MATCH_PARENT` frame and no longer inherits the old pinch-zoom container, which caused the odd zoom and black borders.
- Fullscreen pinch-to-fill zoom now scales only the video (not the whole page), so the seek bar and controls stay in place, and the chosen zoom level persists instead of snapping back.
- Leaving fullscreen with the system back gesture or the player's own controls no longer blocks the app, and exiting fullscreen now returns to portrait automatically.
- A two-finger pinch no longer leaks pointer drags to YouTube, so an imprecise pinch cannot trigger its exit-fullscreen swipe.
- The temporary 2x speed that YouTube activates on press-and-hold is now cancelled inside the pinch: the player's own 500 ms speedmaster timer is cleared, its 2x tooltip is hidden during the gesture and the playback rate is clamped on every frame, so zooming no longer shows or keeps the 2x indicator.
- Ad badges and text-only labels ("Ad", "Anuncio"...) are hidden as soon as an ad is detected, so skipped ads no longer flash their marker for a second.
- Rotating the device with a video open no longer leaves the WebView black until the user touches the screen: a fresh frame is forced after the configuration change.
- Pinch-to-fill no longer flashes black frames: the video is scaled with a CSS transform instead of resizing its layout box, so the WebView video surface is not rebuilt.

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

[Unreleased]: https://github.com/Arben-TEC/de-tube/compare/v0.1.1...HEAD
[0.1.1]: https://github.com/Arben-TEC/de-tube/releases/tag/v0.1.1
[0.1.0]: https://github.com/Arben-TEC/de-tube/releases/tag/v0.1.0
