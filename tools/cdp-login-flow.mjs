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
    ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id === 1) { clearTimeout(timer); try { ws.close(); } catch {} resolve(m.result); } };
    ws.onerror = () => { clearTimeout(timer); reject(new Error("ws error")); };
  });
}
const run = (ws, expression) => cdp(ws, "Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });

(async () => {
  let list = await targets();
  const yt = list.find((t) => t.type === "page" && /youtube\.com/.test(t.url || ""));
  if (!yt) { console.log("Sin target de YouTube"); process.exit(2); }
  const ws = yt.webSocketDebuggerUrl;

  console.log("HUD presente:", JSON.stringify(await run(ws, `!!document.getElementById("detube-hud")`)));

  console.log("\nCandidatos de login:");
  console.log(JSON.stringify(await run(ws, `(() => {
    const out = [];
    const els = document.querySelectorAll("a, button, ytd-button-renderer, tp-yt-paper-button, yt-button-shape");
    for (const el of els) {
      const text = (el.innerText || el.getAttribute("aria-label") || "").trim();
      const href = el.href || (el.querySelector && el.querySelector("a")?.href) || "";
      if (/iniciar sesi|sign in|acceder|login/i.test(text) || /ServiceLogin|accounts\\.google/i.test(href)) {
        out.push({ tag: el.tagName, text: text.slice(0, 60), href, id: el.id, cls: (el.className || "").toString().slice(0, 60) });
      }
    }
    return out.slice(0, 20);
  })()`), null, 2));

  console.log("\nNavegando directamente al ServiceLogin de YouTube...");
  console.log(JSON.stringify(await run(ws, `location.href = "https://accounts.google.com/ServiceLogin?service=youtube&continue=https%3A%2F%2Fwww.youtube.com%2F"; "ok"`)));
  await sleep(8000);

  list = await targets();
  console.log("\nTARGETS:");
  for (const t of list) console.log(` - [${t.type}] ${t.title} :: ${t.url}`);

  const auth = list.find((t) => t.type === "page" && /accounts\.google\./.test(t.url || ""));
  const page = auth || list.find((t) => t.type === "page" && /youtube\.com/.test(t.url || ""));
  if (page) {
    console.log("\nESTADO LOGIN:");
    console.log(JSON.stringify(await run(page.webSocketDebuggerUrl, `({
      href: location.href,
      title: document.title,
      ready: document.readyState,
      inputs: document.querySelectorAll("input").length,
      identifier: !!document.querySelector("#identifierId, input[type=email]"),
      bodyLen: (document.body?.innerText || "").length,
      preview: (document.body?.innerText || "").slice(0, 240)
    })`), null, 2));
  }
})().catch((e) => { console.error("ERROR:", e); process.exit(1); });
