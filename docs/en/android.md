# Android APK

De-Tube can be built as an APK for Android and installed outside Google Play.

## Requirements

- Android SDK with `platform-tools`, a build-tools version and NDK `27.3.13750724`.
- JDK 17.
- Rust with the Android targets:
  - `rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android`
- `ANDROID_HOME`, `ANDROID_NDK_HOME` and `JAVA_HOME` pointing to those folders.

## First-time setup

```bash
npm run tauri android init
npm run android:setup
```

`android:setup` re-applies the project-specific Android code that lives outside
`gen/`:

- `MainActivity.kt` — edge-to-edge insets, launcher icons, the fullscreen host
  and gesture-only back navigation, with no floating back button. It also forces
  a fresh WebView frame after rotating, which used to leave the page black until
  the user touched the screen. On Android the app opens straight on
  `https://m.youtube.com/` (`lib.rs` uses the mobile site as the main window URL),
  so there is no cover to tap through.
- `AndroidWebFullscreenController.kt` — real fullscreen: landscape, system bars
  hidden and the player framed with `MATCH_PARENT`. It adds no overlay button:
  fullscreen is left with the system back gesture or the player's own controls,
  and exiting returns to portrait.
- `src/mobile.js` — fullscreen pinch-to-fill. Spreading two fingers scales only
  the `video` element with a CSS transform until it covers the screen (cropping
  the edges as needed); pinching in restores the original framing. Scaling with a
  transform instead of resizing the video box keeps the WebView video surface
  untouched, so pinching no longer flashes black frames. The seek bar and player
  controls do not scale, one-finger gestures still reach YouTube, and the chosen
  zoom is kept while the video is in fullscreen. During a pinch, touch and
  pointer drags are kept away from YouTube so an imprecise gesture cannot trigger
  its exit-fullscreen swipe, and the temporary 2x from "press and hold" is
  cancelled inside YouTube: its 500 ms speedmaster timer is cleared, its 2x
  tooltip is hidden during the gesture and the playback rate is clamped every
  frame, so zooming never shows or keeps 2x.
- `RustWebChromeClient.kt` — local override of the generated client so
  `onShowCustomView` is not rejected.
- `app/build.gradle.kts` — release signing and exclusion of the generated
  `RustWebChromeClient.kt`.

The launcher icon is copied from `src-tauri/icons/android` and uses the same
De-Tube artwork as the Windows `.exe`.

`src-tauri/gen/` is ignored by git, so run `npm run android:setup` every time
`gen/` is regenerated.

## Build

Debug (fast, big, useful for logcat):

```bash
npm run tauri android build -- --debug --target aarch64 --apk
```

Release (optimized, what you distribute):

```bash
npm run tauri android build -- --target aarch64 --apk
```

The release APK is signed with the debug key so it can be installed by hand. For
a public release, replace `signingConfig = signingConfigs.getByName("debug")`
in `app/build.gradle.kts` with your own keystore (never commit it).

Output:

```
src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release.apk
```

## Installing

```bash
adb install -r app-universal-release.apk
adb shell am start -n com.debloat.detube/.MainActivity
```

## Testing without a phone

The APK can be tested in an Android emulator. There is one hard requirement:
**hardware virtualization** (AMD-V / SVM, or Intel VT-x) must be enabled in the
BIOS/UEFI. Without it, the official Android Emulator refuses to start x86 images.

> **ABI matters.** An emulator runs x86_64 code, so build the APK with
> `--target x86_64` to test there. The `--target aarch64` APK is the one for real
> phones.

### Options

| Option | Needs virtualization | Notes |
| --- | --- | --- |
| **Official Android Emulator (AVD)** | Yes (SVM/VT-x) | Lightest reliable option. Create a small AVD: 2 GB RAM, 2 cores. Same engine used by Android Studio. |
| **Veyra** (GitHub: `Artleboss2/Veyra`) | No, falls back to software (`-accel tcg`) | QEMU + Android-x86 9.0. ~1.1 GB runtime, no admin rights, MIT. Very new project, review the source before running it. |
| **AndroidBox** (GitHub: `Wolklaw/AndroidBox`) | Yes | Clean wrapper around the official emulator. It does not remove the virtualization requirement. |
| **redroid / Waydroid / WSA** | Yes | Practical on Linux or via WSL2/Hyper-V. Not useful while SVM is disabled. |

### Recommended path

1. Enable **SVM Mode** (Gigabyte: *Advanced CPU Settings → SVM Mode*) in the
   BIOS/UEFI. This is free, takes one reboot and unlocks every emulator.
2. Install the emulator and one x86_64 image:

   ```bash
   sdkmanager "emulator" "system-images;android-36;google_apis;x86_64"
   avdmanager create avd -n detube -k "system-images;android-36;google_apis;x86_64" --device pixel_6
   emulator -avd detube -memory 2048 -cores 2
   ```

3. `adb install -r app-universal-release.apk` and open De-Tube.

### Without touching the BIOS

Veyra is the only option found that explicitly falls back to **software
emulation** (`-accel tcg`) when Windows Hypervisor Platform is unavailable. It
runs Android-x86 9.0 (API 28) in QEMU with 1.5–3 GB of guest RAM. Because it is
x86_64 and has no ARM translation yet, build an x86_64 APK for it:

```bash
npm run tauri android build -- --target x86_64 --apk
```

Expect slow boot and stutter, and check that the Android 9 WebView is modern
enough for the YouTube mobile site; update Android System WebView if the page
renders badly.

## Known limitations

- Fullscreen is implemented natively: the player rotates to landscape, hides the
  system bars and fills the screen. The system back gesture (or the player's own
  controls) leaves fullscreen; leaving returns to portrait.
- The app opens directly on `https://m.youtube.com/`; the desktop layout with the
  cover is used on Windows.
- Signing in with Google inside a WebView may be blocked by Google. Use the
  normal YouTube app if sign-in is required, or test signed out.
