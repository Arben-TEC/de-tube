const BASE = "http://127.0.0.1:9222";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function target() {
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

(async () => {
  const t = await target();
  if (!t) { console.log("Sin YouTube"); process.exit(2); }

  const base = await cdp(t.webSocketDebuggerUrl, "Runtime.evaluate", {
    expression: `({ focus: document.hasFocus(), vis: document.visibilityState, hidden: document.hidden })`,
    returnByValue: true,
  });
  console.log("Foco/visibilidad:", JSON.stringify(base));

  const play = await cdp(t.webSocketDebuggerUrl, "Runtime.evaluate", {
    expression: `document.querySelector("video").play().then(() => "playing").catch(e => "error: " + e.name + " " + e.message)`,
    userGesture: true,
    awaitPromise: true,
    returnByValue: true,
  });
  console.log("play() con gesto:", JSON.stringify(play));

  await sleep(3000);
  const state = await cdp(t.webSocketDebuggerUrl, "Runtime.evaluate", {
    expression: `(() => { const p = document.getElementById("movie_player"); const v = document.querySelector("video"); return { playerState: p?.getPlayerState?.(), paused: v?.paused, current: Math.round(v?.currentTime || 0), muted: v?.muted, rate: v?.playbackRate }; })()`,
    returnByValue: true,
  });
  console.log("Estado:", JSON.stringify(state, null, 2));
})().catch((e) => { console.error(e); process.exit(1); });
