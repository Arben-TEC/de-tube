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

(async () => {
  let t = await page();
  if (!t) { console.log("Sin YouTube"); process.exit(2); }
  const ws = t.webSocketDebuggerUrl;
  await run(ws, `location.href = "https://www.youtube.com/watch?v=jNQXAC9IVRw"; "ok"`).catch(() => {});
  await sleep(9000);
  t = await page();
  const state = await run(t.webSocketDebuggerUrl, `(() => {
    const p = document.getElementById("movie_player");
    const v = p && (p.querySelector("video") || document.querySelector("video"));
    const r = window.ytInitialPlayerResponse;
    return {
      href: location.href,
      title: document.title,
      state: p && p.getPlayerState ? p.getPlayerState() : null,
      paused: v ? v.paused : null,
      current: v ? Math.round(v.currentTime || 0) : null,
      playability: r && r.playabilityStatus && r.playabilityStatus.status,
      reason: r && r.playabilityStatus && r.playabilityStatus.reason,
      adPlacements: !!(r && r.adPlacements),
      stats: window.__DETUBE_STATS__,
    };
  })()`);
  console.log(JSON.stringify(state, null, 2));
})().catch((e) => { console.error("ERROR:", e); process.exit(1); });
