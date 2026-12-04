const BASE = "http://127.0.0.1:9222";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const mode = process.argv[2] || "state";

async function targets() {
  return (await fetch(BASE + "/json")).json();
}
function cdp(wsUrl, method, params = {}, timeoutMs = 20000) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const timer = setTimeout(() => { try { ws.close(); } catch {} reject(new Error("timeout")); }, timeoutMs);
    ws.onopen = () => ws.send(JSON.stringify({ id: 1, method, params }));
    ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id === 1) { clearTimeout(timer); try { ws.close(); } catch {} resolve(m.result); } };
    ws.onerror = () => { clearTimeout(timer); reject(new Error("ws error")); };
  });
}
const evaluate = (ws, expression) =>
  cdp(ws, "Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });

async function getButtonRect(ws) {
  const r = await evaluate(ws, `(() => {
    const b = document.querySelector(".ytp-fullscreen-button");
    if (!b) return null;
    const r = b.getBoundingClientRect();
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), w: r.width, h: r.height };
  })()`);
  return r?.result?.value || null;
}

async function clickAt(ws, x, y) {
  await cdp(ws, "Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await cdp(ws, "Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await cdp(ws, "Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
}

async function pressKey(ws, key, code, vk) {
  await cdp(ws, "Input.dispatchKeyEvent", { type: "keyDown", key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  await cdp(ws, "Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
}

const state = (ws) => evaluate(ws, `({
  href: location.href,
  fullscreen: !!document.fullscreenElement,
  inner: [window.innerWidth, window.innerHeight],
  screen: [screen.width, screen.height]
})`);

(async () => {
  const list = await targets();
  const page = list.find((t) => t.type === "page" && /youtube\.com/.test(t.url || ""));
  if (!page) { console.log("Sin target de YouTube"); process.exit(2); }
  const ws = page.webSocketDebuggerUrl;

  if (mode === "enter") {
    // Asegurar una página de vídeo (el botón de fullscreen está en el player).
    const href = (await evaluate(ws, `location.href`))?.result?.value || "";
    if (!/watch\?v=/.test(href)) {
      await evaluate(ws, `location.href = "https://www.youtube.com/watch?v=jNQXAC9IVRw"; "ok"`);
      await sleep(7000);
    }
    // Mostrar controles moviendo el ratón sobre el vídeo.
    const vp = (await evaluate(ws, `(() => {
      const p = document.querySelector(".html5-video-player");
      if (!p) return null;
      const r = p.getBoundingClientRect();
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
    })()`))?.result?.value;
    if (vp) {
      await cdp(ws, "Input.dispatchMouseEvent", { type: "mouseMoved", x: vp.x, y: vp.y });
      await sleep(400);
    }
    const rect = await getButtonRect(ws);
    console.log("Botón fullscreen:", JSON.stringify(rect));
    if (rect && rect.w > 0) {
      await clickAt(ws, rect.x, rect.y);
      await sleep(2000);
    }
    // Si el clic no bastó, enfocar el reproductor y usar la tecla "f".
    let st = (await state(ws))?.result?.value || {};
    if (!st.fullscreen) {
      if (vp) { await clickAt(ws, vp.x, vp.y); await sleep(500); }
      console.log("Probando tecla f.");
      await pressKey(ws, "f", "KeyF", 70);
      await sleep(2500);
    }
  } else if (mode === "exit") {
    await pressKey(ws, "Escape", "Escape", 27);
    await sleep(1500);
  }

  console.log(JSON.stringify(await state(ws), null, 2));
})().catch((e) => { console.error("ERROR:", e); process.exit(1); });
