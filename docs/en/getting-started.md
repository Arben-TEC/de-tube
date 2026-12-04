# Getting started

This guide takes you from a fresh install to watching YouTube without ads.

## 1. Open the app

Launch **De-Tube** from the Start menu. You will see the cover with two buttons:

- **Abrir YouTube** — opens the YouTube window (or focuses it if it is already open).
- **Salir** — quits the application.

Keyboard: <kbd>Enter</kbd> opens YouTube, <kbd>Esc</kbd> quits.

## 2. Sign in with Google

1. In the YouTube window, click **Sign in**.
2. Complete the Google flow, including 2FA or a passkey if your account uses them.
3. The sign-in window stays inside De-Tube; it is not sent to your system browser.

De-Tube never sees, stores or transmits your Google password. The credentials are handled by Google inside the WebView2 window, and only the resulting session cookies are stored locally by WebView2.

> If Google shows *This browser or app may not be secure*, see [Troubleshooting](troubleshooting.md#google-says-the-browser-may-not-be-secure).

## 3. Watch videos

Use YouTube exactly as you would in a browser:

- Your subscriptions, history, playlists, likes and recommendations are the ones from your Google account.
- Quality, subtitles, speed, theater mode and fullscreen work normally.
- YouTube keyboard shortcuts work inside the player (<kbd>Space</kbd>, <kbd>K</kbd>, <kbd>J</kbd>, <kbd>L</kbd>, <kbd>F</kbd>, <kbd>M</kbd>).

### What ad blocking feels like

- Feed, banner and sidebar ads are not rendered.
- Pre-roll and mid-roll ads are muted, accelerated and skipped automatically; you may see a brief black frame instead of the ad.
- After the ad, De-Tube restores the previous volume and playback speed and resumes the main video.
- Because autoplay is enabled, a video can start without an extra click after the ad is skipped.

If an ad starts playing normally, YouTube probably changed its player again: see [Troubleshooting](troubleshooting.md#ads-appear-again).

## 4. Background playback

Minimize the YouTube window and audio keeps playing. This is intentional: De-Tube disables Chromium's background timer throttling for the YouTube window.

To stop playback, use the player controls or close the YouTube window.

## 5. Fullscreen and closing

- **Fullscreen**: use the player button or <kbd>F</kbd>. <kbd>Esc</kbd> leaves fullscreen.
- **Close the YouTube window**: De-Tube hides it and shows the cover again. The session stays signed in.
- **Quit**: use **Salir** on the cover or close the cover window. The app process ends.

## 6. Accounts

You can add or switch Google accounts from the YouTube avatar menu, as usual. All sessions share the same WebView2 profile at:

```text
%LOCALAPPDATA%\com.debloat.detube\youtube
```

To sign out of everything, delete that folder while De-Tube is closed. The next launch starts with a clean profile.

## 7. Privacy and network

| Question | Answer |
| --- | --- |
| Does De-Tube collect telemetry? | No. There is no analytics, account system or backend. |
| Where does traffic go? | To YouTube and Google inside the WebView, plus PayPal only if you click *Invítame a un café*. |
| Is my session uploaded anywhere? | No. Cookies and cache stay in the local WebView2 profile. |
| Does the app read my files? | No. It opens a fixed YouTube URL and a small local cover. |
| Can the cover open arbitrary links? | No. `open_support` only accepts `paypal.com` / `paypal.me`. |

## First-run checklist

- [ ] De-Tube opens and shows the cover.
- [ ] **Abrir YouTube** opens the YouTube window.
- [ ] Google sign-in completes inside the app.
- [ ] A video plays with sound.
- [ ] Minimizing keeps the audio playing.
- [ ] Closing the YouTube window returns to the cover.
- [ ] **Salir** closes the application.

Next: [Examples](examples.md) for common workflows, or [Troubleshooting](troubleshooting.md) if something fails.
