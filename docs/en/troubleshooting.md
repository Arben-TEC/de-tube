# Troubleshooting

Find your symptom, then apply the fix. If nothing works, [open an issue](#reporting-a-problem) with the details listed at the end.

## Quick reference

| Symptom | Likely cause | Section |
| --- | --- | --- |
| The app closes immediately | Missing WebView2 or a crash on startup | [App does not start](#app-does-not-start) |
| The YouTube window is blank or black | Network, WebView2 or GPU issue | [Blank YouTube window](#blank-or-black-youtube-window) |
| Google says the browser may not be secure | Google rejected the embedded WebView | [Google sign-in](#google-says-the-browser-may-not-be-secure) |
| Sign-in opens outside the app | A link escaped the WebView | [Sign-in window](#sign-in-opens-in-the-system-browser) |
| Videos spin forever | Network, DRM or regional restriction | [Playback](#videos-do-not-play) |
| No sound | Windows output, muted player or ad state | [No audio](#no-audio) |
| Ads appear again | YouTube changed the player | [Ads return](#ads-appear-again) |
| Audio stops when minimized | Power settings or a different window | [Background playback](#audio-stops-when-minimized) |
| SmartScreen warning | Unsigned executable | [SmartScreen](#windows-protects-my-pc) |

## App does not start

1. Check that **WebView2 Evergreen** is installed: open *Settings → Apps → Installed apps* and search for **Microsoft Edge WebView2 Runtime**.
2. If it is missing, install it from Microsoft and launch De-Tube again.
3. Try the portable `detube.exe` from the release ZIP, if available, to rule out a broken installer.
4. Check Windows Event Viewer → *Windows Logs → Application* for an error mentioning `detube.exe`.

## Blank or black YouTube window

1. Wait 10–15 seconds: the first load after a reset can be slow.
2. Check your internet connection and open <https://www.youtube.com> in your normal browser.
3. Disable VPNs, proxies or DNS filters temporarily and retry.
4. Update the WebView2 runtime and Windows.
5. If only the video area is black but the page loads, update your GPU driver; WebView2 uses hardware acceleration.
6. Restart De-Tube. If the problem persists, reset the profile (see [Reset the session](#reset-the-session)).

## Google says the browser may not be secure

Google sometimes rejects embedded browsers with *This browser or app may not be secure*.

1. Update Windows and the WebView2 runtime first.
2. Close De-Tube completely and open it again.
3. Try a different network (for example, your phone's hotspot) to rule out a proxy or VPN.
4. Make sure your system date and time are correct.
5. Do not disable Google security features, and never share your password with anyone.

This check is controlled by Google. If it persists, use YouTube in a normal browser until a compatible WebView2 or app update is available, and open an issue with your Windows and WebView2 versions.

## Sign-in opens in the system browser

De-Tube keeps navigation inside the WebView. If a Google window escaped to your browser:

1. Finish the sign-in there and return to De-Tube.
2. Close De-Tube and reopen it; the session should now be inside the app.
3. If it happens again, note which button you clicked and report it.

## Videos do not play

1. Check that the same video plays in your normal browser.
2. Some videos are region-locked, age-restricted or require a channel membership; those restrictions still apply inside De-Tube.
3. Disable VPN/proxy and retry.
4. Clear the WebView profile (see [Reset the session](#reset-the-session)) and sign in again.
5. Update De-Tube to the latest release: YouTube changes its player often.

## No audio

1. Check the Windows volume mixer: De-Tube must not be muted.
2. Click the player once and press <kbd>M</kbd> to toggle mute.
3. If the silence started right after an ad, pause and play the video again; the volume should be restored automatically.
4. Change the default output device in Windows and retry.

## Ads appear again

Ad blocking is client-side and depends on YouTube's current player and endpoints.

1. Update De-Tube to the latest release.
2. Quit and reopen the app so the injected script is reloaded.
3. If ads still play, open an issue with:
   - De-Tube version,
   - Windows and WebView2 versions,
   - the type of ad (pre-roll, mid-roll, feed, banner),
   - your region,
   - whether it happens on every video.

Do not include cookies, account email or screenshots with personal data.

## Audio stops when minimized

1. Make sure you minimized the **YouTube** window, not the cover.
2. Check *Settings → System → Power & battery*: aggressive power saving can suspend background apps.
3. Disable *Energy Saver* temporarily and retry.
4. Some Bluetooth headsets disconnect when idle; test with speakers.

## High CPU or memory use

YouTube is a heavy web app. If usage is abnormal:

1. Close extra tabs or windows inside the app (only the YouTube window runs).
2. Update WebView2 and your GPU driver.
3. Disable hardware acceleration in Windows graphics settings only as a test; it usually increases CPU use.
4. Restart the app to clear the cache.

## Windows protects my PC

The installer is not code-signed yet. Verify the SHA-256 checksum from the release, then use **More info → Run anyway**. Never bypass SmartScreen for a file you did not download from this repository.

## Keyboard does not work

- On the cover: <kbd>Enter</kbd> opens YouTube and <kbd>Esc</kbd> quits.
- Inside YouTube: click the page once to give it focus, then use YouTube shortcuts.
- If <kbd>Esc</kbd> does not leave fullscreen, press <kbd>F</kbd> or use the player button.

## Reset the session

1. Quit De-Tube.
2. Delete:

   ```text
   %LOCALAPPDATA%\com.debloat.detube
   ```

3. Start De-Tube and sign in again.

This removes cookies, cache and the Google session. It does not touch your Google account or any other file.

## Reporting a problem

Open an issue at <https://github.com/Arben-TEC/de-tube/issues> and include:

- De-Tube version (for example `0.1.0`).
- Windows version (`winver`).
- WebView2 version (*Settings → Apps → Installed apps → Microsoft Edge WebView2 Runtime*).
- Installer or build from source.
- Steps to reproduce, expected result and actual result.
- Relevant log text, with emails, tokens and personal data removed.

For security vulnerabilities, **do not open a public issue**; follow [SECURITY.md](../../SECURITY.md).
