const BASE = "http://127.0.0.1:9222";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function targets() { return (await fetch(BASE + "/json")).json(); }

function cdp(wsUrl, method, params = {}, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const timer = setTimeout(() => { try { ws.close(); } catch {} reject(new Error("timeout")); }, timeoutMs);
    ws.onopen = () => ws.send(JSON.stringify({ id: 1, method, params }));
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id === 1) { clearTimeout(timer); try { ws.close(); } catch {} resolve(m.result); }
    };
    ws.onerror = () => { clearTimeout(timer); reject(new Error("ws error")); };
  });
}

const evaluate = (ws, expression) =>
  cdp(ws, "Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });

const DIAG = `(() => {
  const player = document.getElementById("movie_player");
  const video = player && player.querySelector("video");
  return {
    href: location.href,
    state: player && player.getPlayerState ? player.getPlayerState() : null,
    error: player && player.getErrorMessage ? player.getErrorMessage() : null,
    videoReady: video ? video.readyState : null,
    network: video ? video.networkState : null,
    paused: video ? video.paused : null,
    current: video ? Math.round(video.currentTime || 0) : null,
    duration: video ? Math.round(video.duration || 0) : null,
    pausedByPolicy: video ? video.paused : null,
    bodyPreview: (document.body?.innerText || "").slice(0, 400)
  };
})()`;

(async () => {
  let list = await targets();
  let t = list.find((x) => x.type === "page" && /youtube\.com/.test(x.url || ""));
  if (!t) { console.log("Sin YouTube"); process.exit(2); }

  console.log("ANTES:", JSON.stringify(await evaluate(t.webSocketDebuggerUrl, DIAG), null, 2));

  const rect = await evaluate(t.webSocketDebuggerUrl,
    `(() => { const v = document.querySelector("video"); if (!v) return null; const r = v.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  const point = rect?.result?.value;
  if (point) {
    console.log("Click real en el vídeo en", point);
    for (const type of ["mousePressed", "mouseReleased"]) {
      await cdp(t.webSocketDebuggerUrl, "Input.dispatchMouseEvent", {
        type, x: point.x, y: point.y, button: "left", clickCount: 1,
      });
    }
  }

  await sleep(6000);
  console.log("DESPUÉS:", JSON.stringify(await evaluate(t.webSocketDebuggerUrl, DIAG), null, 2));
})().catch((e) => { console.error("ERROR:", e); process.exit(1); });
