/*
 * De-Tube · escritorio.
 * Inyectado solo en la ventana de YouTube para mostrar un pequeño botón
 * flotante de café en una esquina. El clic abre PayPal en el navegador del
 * sistema (la ventana de YouTube intercepta target="_blank" en Rust).
 */
(() => {
  "use strict";
  if (window.__DETUBE_COFFEE__) return;
  window.__DETUBE_COFFEE__ = true;

  const ID = "detube-coffee";
  const SUPPORT_URL = "https://paypal.me/ArbenUrcelay";

  const CSS = `
    #${ID} {
      position: fixed !important;
      right: 14px !important;
      bottom: 14px !important;
      z-index: 2147483647 !important;
      width: 38px !important;
      height: 38px !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      padding: 0 !important;
      margin: 0 !important;
      border-radius: 50% !important;
      background: rgba(14, 14, 20, 0.72) !important;
      border: 1px solid rgba(255, 255, 255, 0.18) !important;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.38) !important;
      color: #ffd479 !important;
      text-decoration: none !important;
      cursor: pointer !important;
      opacity: 0.6 !important;
      transition: opacity 0.15s ease, transform 0.15s ease !important;
      backdrop-filter: blur(6px) !important;
      -webkit-backdrop-filter: blur(6px) !important;
      pointer-events: auto !important;
    }
    #${ID}:hover,
    #${ID}:focus-visible {
      opacity: 1 !important;
      transform: translateY(-1px) scale(1.06) !important;
      outline: none !important;
    }
    #${ID} svg {
      width: 20px !important;
      height: 20px !important;
      display: block !important;
    }
  `;

  function install() {
    const root = document.documentElement;
    if (!root) return;

    if (!document.getElementById(ID + "-style")) {
      const style = document.createElement("style");
      style.id = ID + "-style";
      style.textContent = CSS;
      (document.head || root).appendChild(style);
    }

    if (document.getElementById(ID)) return;

    const link = document.createElement("a");
    link.id = ID;
    link.href = SUPPORT_URL;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.title = "Invítame a un café";
    link.setAttribute("aria-label", "Invítame a un café (PayPal)");
    // YouTube aplica Trusted Types: innerHTML con un string lanza. El icono se
    // construye con la API del DOM.
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    for (const [name, value] of Object.entries({
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "1.8",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    })) {
      svg.setAttribute(name, value);
    }
    for (const d of ["M4 8h13a3 3 0 0 1 0 6h-1", "M6 8V6.5a2.5 2.5 0 0 1 5 0V8", "M5 14a6 6 0 0 0 12 0"]) {
      const path = document.createElementNS(NS, "path");
      path.setAttribute("d", d);
      svg.appendChild(path);
    }
    link.appendChild(svg);
    // Que YouTube no se quede el clic (su router captura enlaces).
    link.addEventListener("click", (event) => event.stopPropagation());
    root.appendChild(link);
  }

  install();
  // YouTube es una SPA y repinta el DOM: se reasegura el botón cada poco.
  setInterval(install, 2000);
})();
