const BASE = "http://127.0.0.1:9222";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function targets() {
  return (await fetch(BASE + "/json")).json();
}

function cdp(wsUrl, method, params = {}, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const timer = setTimeout(() => { try { ws.close(); } catch {} reject(new Error("timeout")); }, timeoutMs);
    ws.onopen = () => ws.send(JSON.stringify({ id: 1, method, params }));
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id === 1) { clearTimeout(timer); try { ws.close(); } catch {} resolve(msg.result); }
    };
    ws.onerror = () => { clearTimeout(timer); reject(new Error("ws error")); };
  });
}

const evalIn = (ws, expression) =>
  cdp(ws, "Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });

(async () => {
  let list = await targets();
  const yt = list.find((t) => t.type === "page" && /youtube\.com/.test(t.url || ""));
  if (!yt) { console.log("Sin target de YouTube"); process.exit(2); }

  console.log("HUD:", JSON.stringify(await evalIn(yt.webSocketDebuggerUrl,
    `({
      hud: !!document.getElementById("detube-hud"),
      hudVisible: !!document.getElementById("detube-hud") && getComputedStyle(document.getElementById("detube-hud")).opacity,
      buttons: document.querySelectorAll("#detube-hud button").length,
      brand: document.getElementById("detube-hud")?.innerText,
      adStyle: !!document.getElementById("detube-adblock-style"),
      active: !!window.__DETUBE_ACTIVE__
    })`), null, 2));

  console.log("\nClick en 'Iniciar sesión'...");
  console.log(await evalIn(yt.webSocketDebuggerUrl,
    `(() => {
      const links = [...document.querySelectorAll("a")].map(a => a.href).filter(h => /accounts\\.google\\.com|ServiceLogin/i.test(h));
      const link = [...document.querySelectorAll("a")].find(a => /accounts\\.google\\.com|ServiceLogin/i.test(a.href));
      if (!link) return "sin enlace de login";
      link.click();
      return "click -> " + link.href;
    })()`));

  await sleep(7000);
  list = await targets();
  console.log("\nTARGETS TRAS LOGIN:");
  for (const t of list) console.log(` - [${t.type}] ${t.title} :: ${t.url}`);

  const auth = list.find((t) => t.type === "page" && /accounts\.google\.com/.test(t.url || ""));
  const page = auth || list.find((t) => t.type === "page" && /youtube\.com/.test(t.url || ""));
  if (page) {
    console.log("\nPÁGINA DE LOGIN:");
    console.log(JSON.stringify(await evalIn(page.webSocketDebuggerUrl,
      `({
        href: location.href,
        title: document.title,
        ready: document.readyState,
        bodyLen: (document.body?.innerText || "").length,
        preview: (document.body?.innerText || "").slice(0, 300)
      })`), null, 2));
  } else {
    console.log("No apareció target de login (posible popup bloqueado).");
  }
})().catch((e) => { console.error("ERROR:", e); process.exit(1); });
