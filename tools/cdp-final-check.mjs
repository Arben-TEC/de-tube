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

const run = (ws, expression, userGesture = false) =>
  cdp(ws, "Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true, userGesture });

const STATE = `(() => {
  const p = document.getElementById("movie_player");
  const v = document.querySelector("video");
  const r = window.ytInitialPlayerResponse;
  return {
    href: location.href,
    title: document.title,
    hud: !!document.getElementById("detube-hud"),
    active: !!window.__DETUBE_ACTIVE__,
    playability: r && r.playabilityStatus && r.playabilityStatus.status,
    reason: r && r.playabilityStatus && r.playabilityStatus.reason,
    formats: r && r.streamingData ? (r.streamingData.formats || []).length + (r.streamingData.adaptiveFormats || []).length : 0,
    adPlacements: !!(r && r.adPlacements),
    playerState: p && p.getPlayerState ? p.getPlayerState() : null,
    current: v ? Math.round(v.currentTime || 0) : null,
    paused: v ? v.paused : null,
    duration: v ? Math.round(v.duration || 0) : null,
    adShowing: !!p && (p.classList.contains("ad-showing") || p.classList.contains("ad-interrupting"))
  };
})()`;

(async () => {
  let t = await page();
  if (!t) { console.log("Sin YouTube"); process.exit(2); }
  if (!/watch\?v=/.test(t.url || "")) {
    await run(t.webSocketDebuggerUrl, `location.href = "https://www.youtube.com/watch?v=dQw4w9WgXcQ"; "go"`).catch(() => {});
    await sleep(7000);
    t = await page();
  }
  await run(t.webSocketDebuggerUrl, `location.reload(); "reload"`).catch(() => {});
  await sleep(9000);
  t = await page();
  console.log("ESTADO TRAS RECARGA:", JSON.stringify(await run(t.webSocketDebuggerUrl, STATE), null, 2));

  console.log("playVideo():", JSON.stringify(await run(t.webSocketDebuggerUrl,
    `(() => { const p = document.getElementById("movie_player"); if (!p) return "sin player"; p.playVideo(); return "playVideo"; })()`, true)));

  await sleep(6000);
  t = await page();
  console.log("ESTADO TRAS 6s:", JSON.stringify(await run(t.webSocketDebuggerUrl, STATE), null, 2));
})().catch((e) => { console.error(e); process.exit(1); });
