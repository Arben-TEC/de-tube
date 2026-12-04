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

async function pageTarget() {
  const list = await targets();
  return list.find((t) => t.type === "page") || null;
}

const STATE = `(() => {
  const player = document.getElementById("movie_player");
  const video = player && player.querySelector("video");
  return {
    href: location.href,
    title: document.title,
    hud: !!document.getElementById("detube-hud"),
    adShowing: !!player && (player.classList.contains("ad-showing") || player.classList.contains("ad-interrupting")),
    adPlacements: !!(window.ytInitialPlayerResponse && window.ytInitialPlayerResponse.adPlacements),
    playerAds: !!(window.ytInitialPlayerResponse && window.ytInitialPlayerResponse.playerAds),
    adEls: document.querySelectorAll("ytd-ad-slot-renderer, #masthead-ad, .ytp-ad-module, .ytp-ad-overlay-container").length,
    duration: video ? Math.round(video.duration || 0) : null,
    current: video ? Math.round(video.currentTime || 0) : null,
    paused: video ? video.paused : null,
    muted: video ? video.muted : null
  };
})()`;

(async () => {
  let t = await pageTarget();
  if (!t) { console.log("Sin página"); process.exit(2); }

  console.log("Navegando a vídeo...");
  await evaluate(t.webSocketDebuggerUrl, `location.href = "https://www.youtube.com/watch?v=dQw4w9WgXcQ"; "ok"`).catch(() => {});
  await sleep(9000);

  t = await pageTarget();
  console.log("Tras cargar:", JSON.stringify(await evaluate(t.webSocketDebuggerUrl, STATE), null, 2));

  await evaluate(t.webSocketDebuggerUrl,
    `(() => { const v = document.querySelector("video"); if (v) { v.muted = false; v.play().catch(() => {}); } return "play"; })()`).catch(() => {});
  await sleep(6000);

  t = await pageTarget();
  console.log("Tras 6s de reproducción:", JSON.stringify(await evaluate(t.webSocketDebuggerUrl, STATE), null, 2));
})().catch((e) => { console.error("ERROR:", e); process.exit(1); });
