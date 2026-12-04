const BASE = "http://127.0.0.1:9222";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function page() {
  const list = await (await fetch(BASE + "/json")).json();
  return list.find((t) => t.type === "page" && /youtube\.com/.test(t.url || ""));
}

function cdp(wsUrl, method, params = {}, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const timer = setTimeout(() => { try { ws.close(); } catch {} reject(new Error("timeout")); }, timeoutMs);
    ws.onopen = () => ws.send(JSON.stringify({ id: 1, method, params }));
    ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id === 1) { clearTimeout(timer); try { ws.close(); } catch {} resolve(m.result); } };
    ws.onerror = () => { clearTimeout(timer); reject(new Error("ws error")); };
  });
}
const run = (ws, expression) => cdp(ws, "Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });

const SAMPLE = `(() => {
  const p = document.getElementById("movie_player");
  const v = p && (p.querySelector("video") || document.querySelector("video"));
  return {
    t: Date.now(),
    state: p && p.getPlayerState ? p.getPlayerState() : null,
    adClass: !!p && (p.classList.contains("ad-showing") || p.classList.contains("ad-interrupting")),
    adOverlay: !!p && !!(p.querySelector(".ytp-ad-player-overlay, .ytp-ad-image-overlay, .ytp-ad-text-overlay")?.getBoundingClientRect().width),
    adVideo: !!p && !!(p.querySelector(".ytp-ad-module video")?.getBoundingClientRect().width),
    skipBtn: !!document.querySelector(".ytp-ad-skip-button, .ytp-skip-ad-button, .ytp-ad-skip-button-modern"),
    pauseOverlay: !!document.querySelector(".ytp-large-play-button")?.getBoundingClientRect().width,
    paused: v ? v.paused : null,
    current: v ? Math.round(v.currentTime || 0) : null,
  };
})()`;

(async () => {
  let t = await page();
  if (!t) { console.log("Sin YouTube"); process.exit(2); }

  // Vídeo largo (~10 min) con anuncios típicos mid-roll
  await run(t.webSocketDebuggerUrl, `location.href = "https://www.youtube.com/watch?v=9bZkp7q19f0"; "ok"`).catch(() => {});
  await sleep(8000);

  const samples = [];
  for (let i = 0; i < 40; i++) {
    t = await page();
    if (!t) break;
    const r = await run(t.webSocketDebuggerUrl, SAMPLE).catch(() => null);
    const s = r?.result?.value;
    if (s) samples.push(s);
    await sleep(250);
  }

  const ads = samples.filter((s) => s.adClass || s.adOverlay || s.adVideo || s.skipBtn);
  const pauses = samples.filter((s) => s.paused);
  console.log("Muestras:", samples.length);
  console.log("Muestras con anuncio:", ads.length);
  console.log("Muestras pausado:", pauses.length);
  if (ads.length) console.log("-primeras con anuncio:", JSON.stringify(ads.slice(0, 8), null, 2));
  console.log("Estado final:", JSON.stringify(samples[samples.length - 1], null, 2));
  console.log("Progreso currentTime:", samples[0]?.current, "->", samples[samples.length - 1]?.current);
})().catch((e) => { console.error("ERROR:", e); process.exit(1); });
