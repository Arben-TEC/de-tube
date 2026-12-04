// Inspección del WebView de De-Tube vía CDP (WebView2 --remote-debugging-port=9222).
const BASE = "http://127.0.0.1:9222";

async function targets() {
  const res = await fetch(BASE + "/json");
  return res.json();
}

function evaluate(wsUrl, expression, timeoutMs = 20000) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const timer = setTimeout(() => {
      try { ws.close(); } catch {}
      reject(new Error("timeout"));
    }, timeoutMs);
    ws.onopen = () => {
      ws.send(JSON.stringify({
        id: 1,
        method: "Runtime.evaluate",
        params: { expression, returnByValue: true, awaitPromise: true },
      }));
    };
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id === 1) {
        clearTimeout(timer);
        try { ws.close(); } catch {}
        resolve(msg.result);
      }
    };
    ws.onerror = () => {
      clearTimeout(timer);
      reject(new Error("ws error"));
    };
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  let list = await targets();
  console.log("TARGETS INICIALES:");
  for (const t of list) console.log(` - [${t.type}] ${t.title} :: ${t.url}`);

  const main = list.find((t) => (t.url || "").startsWith("tauri://") || t.title === "De-Tube");
  if (!main) {
    console.log("No encuentro la portada. ¿Está abierta la app?");
    process.exit(1);
  }

  console.log("\nPORTADA:");
  console.log(JSON.stringify(await evaluate(
    main.webSocketDebuggerUrl,
    `({ tauri: typeof window.__TAURI__, title: document.title, ready: document.readyState, button: !!document.getElementById("open") })`
  ), null, 2));

  console.log("\nClick en 'Abrir YouTube'...");
  console.log(JSON.stringify(await evaluate(
    main.webSocketDebuggerUrl,
    `(() => { const b = document.getElementById("open"); if (!b) return "sin boton"; b.click(); return "click ok"; })()`
  )));

  await sleep(9000);

  list = await targets();
  console.log("\nTARGETS TRAS ABRIR:");
  for (const t of list) console.log(` - [${t.type}] ${t.title} :: ${t.url}`);

  const yt = list.find((t) => t.type === "page" && /youtube\.com/.test(t.url || ""));
  if (!yt) {
    console.log("No hay target de YouTube. La ventana no navegó.");
    process.exit(2);
  }

  console.log("\nESTADO YOUTUBE:");
  console.log(JSON.stringify(await evaluate(
    yt.webSocketDebuggerUrl,
    `({
      href: location.href,
      title: document.title,
      ready: document.readyState,
      active: !!window.__DETUBE_ACTIVE__,
      hud: !!document.getElementById("detube-hud"),
      bodyLen: (document.body && document.body.innerText || "").length,
      bodyPreview: (document.body && document.body.innerText || "").slice(0, 400),
      adElements: document.querySelectorAll("ytd-ad-slot-renderer, #masthead-ad, .ytp-ad-module").length,
      adPlacements: !!(window.ytInitialPlayerResponse && window.ytInitialPlayerResponse.adPlacements),
      htmlLen: (document.documentElement && document.documentElement.outerHTML || "").length,
      wv: !!navigator.userAgent
    })`
  ), null, 2));
})().catch((err) => {
  console.error("ERROR:", err);
  process.exit(1);
});
