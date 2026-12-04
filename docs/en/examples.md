# Examples

Practical workflows and what to expect from De-Tube 0.1.0.

## 1. Watch a long video without mid-roll breaks

1. Open **De-Tube** → **Abrir YouTube**.
2. Search for a long video or open it from your subscriptions.
3. Play it and leave the window open.

**Expected:** pre-roll and mid-roll ads are muted, accelerated and skipped. The main video resumes at the point where it was interrupted, with the volume and speed you had set.

## 2. Listen to music while working

1. Start a playlist or a long mix.
2. Minimize the YouTube window.

**Expected:** audio keeps playing. Chromium's background timer throttling is disabled for this window, so playback is not paused or slowed down.

3. Restore the window to change tracks or pause.

## 3. Watch a tutorial in fullscreen

1. Start a video.
2. Press <kbd>F</kbd> or click the fullscreen button in the player.
3. Press <kbd>Esc</kbd> to leave fullscreen.

**Expected:** fullscreen uses the whole screen and keeps working after ads are skipped. Leaving fullscreen returns to the normal player, not to the cover.

## 4. Switch between Google accounts

1. Click your avatar in YouTube.
2. Choose **Switch account** or **Add account**.
3. Complete the Google flow in the window that opens.

**Expected:** the new account keeps its own history and subscriptions. All accounts share the same local WebView2 profile, so they stay signed in between restarts.

## 5. Sign out and reset the session

1. Quit De-Tube (**Salir**).
2. Delete this folder:

   ```text
   %LOCALAPPDATA%\com.debloat.detube\youtube
   ```

3. Start De-Tube again and open YouTube.

**Expected:** YouTube asks you to sign in again. Nothing else on your computer is removed.

> Deleting the folder also removes the cache. The first load after a reset may take a little longer.

## 6. Update without losing the session

1. Run the installer of the new version over the old one.
2. Open De-Tube.

**Expected:** you are still signed in, because the session lives in `%LOCALAPPDATA%`, not in the installation folder.

## 7. Inspect the ad blocker (developers)

The remote debugging port is available **only in debug builds**:

```powershell
$env:DETUBE_CDP = "1"
npm run dev
```

Then, in another terminal, use the scripts in `tools/` (they expect port `9222`):

```powershell
node tools/cdp-inspect.mjs
node tools/cdp-adtest.mjs
```

Inside the YouTube page you can read the counters:

```js
window.__DETUBE_STATS__
// { adTicks, seekAttempts, seekOk, skipClicks, rateSet, firstAdAt, lastAdAt, resumes }
```

**Expected:** `adTicks` grows while an ad is being handled and `resumes` grows when the main video is resumed. Release builds ignore `DETUBE_CDP` and never open the port.

## 8. Support the project

1. On the cover, click **Invítame a un café**.

**Expected:** the link opens in your default browser. De-Tube only allows PayPal hosts; any other URL is rejected by the Rust command.

## 9. Uninstall and clean up

1. **Settings → Apps → Installed apps → De-Tube → Uninstall**.
2. Optional: delete `%LOCALAPPDATA%\com.debloat.detube`.

**Expected:** the app and its installer entry are removed. The optional second step removes the saved Google session and cache.
