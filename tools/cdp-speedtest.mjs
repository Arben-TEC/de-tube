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

  console.log("Estadísticas iniciales:", JSON.stringify(await run(ws, `window.__DETUBE_STATS__ || null`)));

  // Simular un anuncio de 15s: clase ad-showing + vídeo con duración 15.
  console.log("Inyectando anuncio simulado de 15s...");
  await run(ws, `(() => {
    const p = document.getElementById("movie_player");
    if (!p) return "sin player";
    p.classList.add("ad-showing");
    const v = p.querySelector("video");
    if (v) {
      // Forzar duración larga mediante un clip de datos mínimo no hace falta:
      // usamos el vídeo real y sobreescribimos duration temporalmente.
      Object.defineProperty(v, "duration", { configurable: true, get: () => 15 });
      Object.defineProperty(v, "currentTime", {
        configurable: true,
        writable: true,
        value: 0,
      });
    }
    window.__DETUBE_AD_SIM__ = Date.now();
    return "inyectado";
  })()`);
  await sleep(3000);

  console.log("Tras 3s:", JSON.stringify(await run(ws, `window.__DETUBE_STATS__`)));
  console.log("Clase ad-showing presente:", JSON.stringify(await run(ws,
    `document.getElementById("movie_player").classList.contains("ad-showing")`)));

  // Limpiar simulación
  await run(ws, `document.getElementById("movie_player").classList.remove("ad-showing"); "ok"`);
  await sleep(1500);
  console.log("Estado final:", JSON.stringify(await run(ws, `({
    stats: window.__DETUBE_STATS__,
    paused: document.querySelector("video")?.paused,
    current: Math.round(document.querySelector("video")?.currentTime || 0)
  })`)));
})().catch((e) => { console.error("ERROR:", e); process.exit(1); });
