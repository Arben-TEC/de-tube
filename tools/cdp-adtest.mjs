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
  const v = p && (p.querySelector("video") || document.querySelector("video"));
  const r = window.ytInitialPlayerResponse;
  return {
    href: location.href,
    title: document.title,
    hud: !!document.getElementById("detube-hud"),
    adShowing: !!p && (p.classList.contains("ad-showing") || p.classList.contains("ad-interrupting")),
    adPlacements: !!(r && r.adPlacements),
    playerAds: !!(r && r.playerAds),
    state: p && p.getPlayerState ? p.getPlayerState() : null,
    paused: v ? v.paused : null,
    current: v ? Math.round(v.currentTime || 0) : null,
    duration: v ? Math.round(v.duration || 0) : null,
    adText: (document.body?.innerText || "").includes("Anuncio") || (document.body?.innerText || "").includes("Advertisement"),
  };
})()`;

(async () => {
  let t = await page();
  if (!t) { console.log("Sin YouTube"); process.exit(2); }

  console.log("Navegando a vídeo con anuncios...");
  await run(t.webSocketDebuggerUrl, `location.href = "https://www.youtube.com/watch?v=jNQXAC9IVRw"; "ok"`).catch(() => {});
  await sleep(10000);

  t = await page();
  console.log("ESTADO INICIAL (sin pulsar play):", JSON.stringify(await run(t.webSocketDebuggerUrl, STATE), null, 2));

  await sleep(6000);
  t = await page();
  console.log("ESTADO TRAS 6s (sin pulsar play):", JSON.stringify(await run(t.webSocketDebuggerUrl, STATE), null, 2));
})().catch((e) => { console.error("ERROR:", e); process.exit(1); });
