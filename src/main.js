const api = window.__TAURI__;

const openBtn = document.getElementById("open");
const quitBtn = document.getElementById("quit");

// La misma portada se reutiliza en escritorio y en Android.
if (/Android/i.test(navigator.userAgent)) {
  const platform = document.getElementById("platform");
  if (platform) platform.textContent = "Android";
}

async function openYouTube() {
  if (openBtn.disabled) return;
  openBtn.disabled = true;
  try {
    await api.core.invoke("open_youtube");
  } catch (err) {
    console.error("No se pudo abrir YouTube:", err);
    alert("No se pudo abrir YouTube:\n" + String(err));
  } finally {
    setTimeout(() => { openBtn.disabled = false; }, 700);
  }
}

openBtn.addEventListener("click", openYouTube);

// El enlace de PayPal se abre siempre en el navegador del sistema.
document.querySelectorAll('a[target="_blank"]').forEach((a) => {
  a.addEventListener("click", async (event) => {
    event.preventDefault();
    try {
      await api.core.invoke("open_support", { url: a.href });
    } catch (err) {
      console.error("No se pudo abrir PayPal:", err);
    }
  });
});

quitBtn.addEventListener("click", async () => {
  try {
    await api.window.getCurrentWindow().close();
  } catch {
    window.close();
  }
});

window.addEventListener("keydown", (e) => {
  if (e.key === "Enter") openYouTube();
  if (e.key === "Escape") quitBtn.click();
});
