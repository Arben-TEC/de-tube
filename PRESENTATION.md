# De-Tube · Project showcase

<p align="center">
  <img src="src-tauri/icons/128x128.png" width="96" alt="De-Tube icon" />
</p>

<p align="center">
  <strong>YouTube, without the ads. Your account, your history, your player.</strong><br />
  <a href="PRESENTACION.md">Léelo en español</a> ·
  <a href="README.md">README</a> ·
  <a href="docs/README.md">Documentation</a>
</p>

![De-Tube cover window](docs/assets/cover-window.png)

---

## What this is

De-Tube is a small Windows desktop app that opens **the real YouTube interface** in its own window, signed in with **your own Google account**. It is not a clone, it is not a scraped video list, and you do not start from scratch: you sign in as usual and keep your subscriptions, history, playlists, liked videos and recommendations.

What changes is the obvious thing: **the ads are gone**. And they are gone properly — without breaking the player, without fighting your session, and without sending you to some strange server.

There is a simple idea behind it: someone who wants to watch a video should not have to battle six interruptions, or pay a subscription to watch what they were already watching. De-Tube tries to give that back — **watching what you came to watch**.

---

## Why I built it

I will not pretend this came from a market strategy. It comes from a real annoyance and from an idea that shows up far too often in today's software: **more and more things are rented, fewer and fewer things are owned**.

These days even basic tools live behind a subscription. Programs you used to buy once and use for ten years are now paid monthly. Features that should be obvious are locked behind the "Pro" tier. Licenses have become expensive, plans multiply, and users end up paying for layers of things that used to be included.

De-Tube is my small answer to that: **useful, direct, free software**, built with modern tools and meant for ordinary people, not only for those who can afford yet another subscription.

There is a phrase that sums up the intent fairly well: **building for the people**. Not for the showcase, not for the investor, not for the product ranking. For the person who opens their laptop after lunch and wants to watch a documentary without being interrupted.

---

## AI, used for something good

A lot is said about AI from a place of fear: that it replaces, that it automates, that it leaves us without work. And there are fair questions to ask. But there is another side, and it is the one that interests me: **AI as a tool that helps build things that used to be out of reach for a single person**.

De-Tube is a small but real example. A solo developer with limited time can now:

- audit dependencies and look for vulnerabilities;
- review an app's security before publishing it;
- write decent bilingual documentation;
- find personal data leaks in the code;
- organise the project, the commits and the releases.

That used to take hours, or a whole team. Today it is just another tool, like the compiler or the debugger once were. **AI does not decide what to build or why; that is still human.** What it does is lower the cost of doing it well.

That is the part I want to highlight here: **AI for good** means using it to create, to review, to document, so that more people can publish free, safe, carefully made software. Not to flood the internet with noise, but so that a small idea reaches someone and actually works.

---

## What it does

- **The real YouTube UI** — sign in with Google and keep your subscriptions, history, playlists, likes and recommendations.
- **Multi-layer ad blocking** — cleans the player response, filters `youtubei` ad endpoints, hides feed and player ad slots, and skips or accelerates ad breaks.
- **Automatic resume** — mutes only during the ad, speeds it up, seeks to the end, then restores volume, speed and state so the main video continues.
- **Background playback** — audio keeps playing when the window is minimised.
- **Fullscreen, theater mode and Google pop-ups** — everything stays inside the app, including sign-in windows and 2FA.
- **Persistent session** — your Google session survives restarts in a local WebView2 profile.
- **No telemetry** — no analytics, no own accounts, no backend. Traffic goes to YouTube/Google and, only if you click it, to PayPal.
- **Hardened by default** — strict CSP, external links behind an allowlist and remote debugging disabled in release builds.

<details>
<summary><strong>See the cover captures</strong></summary>

<br />

| Full cover window | Editorial detail |
| --- | --- |
| ![De-Tube cover window](docs/assets/cover-window.png) | ![Cover detail](docs/assets/cover-detail.png) |

| Preview card |
| --- |
| ![Cover preview](docs/assets/cover-preview.png) |

</details>

---

## How it is built

Tauri 2 and Rust host a **WebView2** window pointed at `https://www.youtube.com/`. Before YouTube's own JavaScript runs, an initialisation script:

1. strips `adPlacements`, `playerAds` and `adSlots` from `ytInitialPlayerResponse`;
2. wraps `fetch` and `XMLHttpRequest` to clean `/youtubei/v1/player` responses and short-circuit ad endpoints;
3. injects CSS that hides ad renderers and the player ad UI;
4. every 100 ms detects ad playback, mutes it, speeds it up to 16×, seeks to the end, clicks skip/close buttons, then restores the previous state.

The cover is plain HTML, CSS and JavaScript with no bundler. The Rust side exposes **only two commands**, `open_youtube` and `open_support` (allowlisted to PayPal), and grants them only to the local cover window. The remote YouTube window **cannot invoke them**.

```text
src/                 cover (HTML/CSS/JS) and the injected ad-block script
src-tauri/           Rust host, Tauri config, icons and capabilities
docs/                bilingual documentation (English / Español)
tools/               local CDP and QA scripts (development only)
```

**Requirements:** Windows 10 or 11 x64, WebView2 Evergreen and about 10 MB of disk. To build: Node.js 20+, Rust stable and Visual Studio 2022 Build Tools with the C++ workload.

```powershell
git clone https://github.com/Arben-TEC/de-tube.git
cd de-tube
npm install
npm run build
```

---

## What comes next

- [ ] **Android APK, outside the Play Store** — the next big goal: bring De-Tube to mobile as an APK you can install directly, without depending on the store or its rules.
- [ ] English UI and an in-app language switch.
- [ ] Tray icon and mini-player.
- [ ] Signed builds and automatic updates.
- [ ] Automated tests for the ad-block script.

The APK is the piece I care about most: **software people can download and use without asking a platform for permission**. If it can be done on Windows, it should be possible on a phone too.

---

## Free apps for a coffee

This is the deal, literally:

**I make free apps. If they help you and you feel like it, you buy me a coffee.**

No subscription, no Pro plan, no locked features, no fine print. If De-Tube saves you ads and you find it useful, and you want to give something back, a coffee is enough. If you can't or don't want to, that's fine too: the app remains yours and remains free.

<p align="center">
  <a href="https://paypal.me/ArbenUrcelay"><strong>☕ Buy me a coffee on PayPal</strong></a>
</p>

That link only opens if you click it. The app sends nothing on its own.

---

## Independence and responsibility

De-Tube is an independent personal project. It is **not affiliated with, endorsed by, or sponsored by Google or YouTube**. Client-side ad blocking may conflict with YouTube's Terms of Service in your country. Use it at your own risk, only with content you are allowed to watch, and respect local law.

The binary is not code-signed yet, so SmartScreen may show *Windows protected your PC*. Choose **More info → Run anyway** only if you downloaded it from this repository.

---

## Credits and license

Built and maintained by **[Arben-TEC](https://github.com/Arben-TEC)**.

[MIT](LICENSE) © 2026 Arben-TEC.

YouTube and Google are trademarks of Google LLC. This project is not affiliated with them.

<p align="center">
  <sub>Made with care, some coffee and far less patience than it looks.</sub>
</p>
