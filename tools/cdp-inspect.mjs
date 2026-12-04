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
    ws.onerror = () => { clearTimeout(timer); reject(new Error("ws error")); };
  });
}

(async () => {
  const list = await targets();
  console.log("TARGETS:");
  for (const t of list) console.log(` - [${t.type}] ${t.title} :: ${t.url}`);

  const pages = list.filter((t) => t.type === "page");
  for (const t of pages) {
    const out = await evaluate(
      t.webSocketDebuggerUrl,
      `({
        href: location.href,
        title: document.title,
        ready: document.readyState,
        active: !!window.__DETUBE_ACTIVE__,
        hud: !!document.getElementById("detube-hud"),
        bodyLen: (document.body && document.body.innerText || "").length,
        bodyPreview: (document.body && document.body.innerText || "").slice(0, 240),
        htmlLen: (document.documentElement && document.documentElement.outerHTML || "").length,
        adElements: document.querySelectorAll("ytd-ad-slot-renderer, #masthead-ad, .ytp-ad-module").length,
        adPlacements: !!(window.ytInitialPlayerResponse && window.ytInitialPlayerResponse.adPlacements),
        ua: navigator.userAgent
      })`
    ).catch((e) => ({ error: String(e) }));
    console.log(`\n=== ${t.url}\n` + JSON.stringify(out, null, 2));
  }
})().catch((err) => { console.error("ERROR:", err); process.exit(1); });
