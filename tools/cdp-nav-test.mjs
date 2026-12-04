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

  console.log("Sesión:", JSON.stringify(await run(ws, `({
    loggedIn: (() => { try { return window.ytcfg.get("LOGGED_IN"); } catch (e) { return "?"; } })(),
    hasAvatar: !!document.querySelector("ytd-topbar-menu-button-renderer #avatar-btn, #avatar-btn img"),
    signInBtn: !!document.querySelector('a[href*="ServiceLogin"], ytd-button-renderer a[href*="accounts.google"]')
  })`)));

  console.log("\nNavegando a google.es (antes se externalizaba)...");
  console.log(JSON.stringify(await run(ws, `location.href = "https://www.google.es/"; "ok"`)));
  await sleep(7000);
  list = await targets();
  const page = list.find((t) => t.type === "page");
  console.log("Target actual:", page && page.url);
  if (page) {
    console.log("Estado:", JSON.stringify(await run(page.webSocketDebuggerUrl, `({
      href: location.href,
      title: document.title,
      ready: document.readyState,
      bodyLen: (document.body?.innerText || "").length
    })`)));
  }

  console.log("\nVolviendo a YouTube...");
  if (page) await run(page.webSocketDebuggerUrl, `location.href = "https://www.youtube.com/"; "ok"`).catch(() => {});
  await sleep(6000);
  list = await targets();
  console.log("Target final:", list.find((t) => t.type === "page")?.url);
})().catch((e) => { console.error("ERROR:", e); process.exit(1); });
