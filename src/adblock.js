/*
 * De-Tube · userscript inyectado en el WebView de YouTube.
 * Se ejecuta antes que el JS de la página en cada navegación.
 */
(() => {
  "use strict";
  if (window.__DETUBE_ACTIVE__) return;
  window.__DETUBE_ACTIVE__ = true;

  /* ---------- 1. Limpieza de la respuesta inicial del reproductor ---------- */
  try {
    let stored;
    Object.defineProperty(window, "ytInitialPlayerResponse", {
      configurable: true,
      get() { return stored; },
      set(value) {
        try {
          if (value && typeof value === "object") {
            delete value.adPlacements;
            delete value.playerAds;
            delete value.adSlots;
          }
        } catch (_) {}
        stored = value;
      },
    });
  } catch (_) {}

  /* ---------- 1b. Limpiar respuestas de la API del reproductor (navegación SPA) ---------- */
  // YouTube pide /youtubei/v1/player al cambiar de vídeo sin recargar. Ahí vienen
  // los adPlacements de los anuncios mid-roll de vídeos largos. Se eliminan antes
  // de que el reproductor los lea, para que nunca programe un corte publicitario.
  function stripAdsFromResponse(data) {
    if (!data || typeof data !== "object") return data;
    for (const key of ["adPlacements", "playerAds", "adSlots"]) {
      if (key in data) delete data[key];
    }
    return data;
  }

  function cleanJsonText(text) {
    if (!text || typeof text !== "string") return text;
    try {
      const data = JSON.parse(text);
      return JSON.stringify(stripAdsFromResponse(data));
    } catch (_) {
      return text;
    }
  }

  try {
    const nativeFetch = window.fetch;
    if (typeof nativeFetch === "function") {
      window.fetch = function (...args) {
        return nativeFetch.apply(this, args).then((response) => {
          try {
            const raw = args[0];
            const url = typeof raw === "string" ? raw : (raw && raw.url) || "";
            if (AD_ENDPOINT_RE.test(url)) {
              // Petición de anuncio: devolver una respuesta vacía y válida.
              return new Response("{}", {
                status: 200,
                statusText: "OK",
                headers: { "Content-Type": "application/json" },
              });
            }
            if (/youtubei\/v1\/player/.test(url) && response && typeof response.clone === "function") {
              return response
                .clone()
                .text()
                .then((text) =>
                  new Response(cleanJsonText(text), {
                    status: response.status,
                    statusText: response.statusText,
                    headers: response.headers,
                  })
                )
                .catch(() => response);
            }
          } catch (_) {}
          return response;
        });
      };
    }
  } catch (_) {}

  // Bloquear también las peticiones que devuelven los anuncios (get_ad/ads).
  // Al no llegar el anuncio, YouTube pasa al vídeo principal directamente.
  const AD_ENDPOINT_RE = /youtubei\/v1\/(get_ad|getad|ads|player_ad|getAdPlacements)/i;

  try {
    const nativeOpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (method, url, ...rest) {
      const u = String(url);
      this.__detubeIsPlayer = /youtubei\/v1\/player/.test(u);
      this.__detubeIsAd = AD_ENDPOINT_RE.test(u);
      if (this.__detubeIsAd) {
        // Abortar antes de enviar para que no haya vídeo de anuncio que cargar.
        try { this.abort(); } catch (_) {}
      }
      return nativeOpen.call(this, method, url, ...rest);
    };
    for (const prop of ["responseText", "response"]) {
      const descriptor = Object.getOwnPropertyDescriptor(XMLHttpRequest.prototype, prop);
      if (!descriptor || typeof descriptor.get !== "function") continue;
      Object.defineProperty(XMLHttpRequest.prototype, prop, {
        configurable: true,
        get() {
          const value = descriptor.get.call(this);
          if (!this.__detubeIsPlayer) return value;
          if (typeof value === "string") return cleanJsonText(value);
          if (prop === "response" && value && typeof value === "object") {
            stripAdsFromResponse(value);
          }
          return value;
        },
      });
    }
  } catch (_) {}

  /* ---------- 2. CSS antianuncios (invisible total) ---------- */
  const AD_CSS = `
    /* Anuncios del feed y la portada */
    ytd-ad-slot-renderer,
    ytd-in-feed-ad-layout-renderer,
    ytd-banner-promo-renderer,
    ytd-statement-banner-renderer,
    ytd-brand-video-shelf-renderer,
    ytd-brand-video-singleton-renderer,
    ytd-primetime-promo-renderer,
    ytd-mealbar-promo-renderer,
    ytd-promoted-sparkles-web-renderer,
    ytd-promoted-video-renderer,
    ytd-compact-promoted-video-renderer,
    ytd-display-ad-renderer,
    ytd-companion-slot-renderer,
    ytd-action-companion-ad-renderer,
    ytd-player-legacy-desktop-watch-ads-renderer,
    ytd-ads-engagement-panel-content-renderer,
    ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-ads"],
    ytd-rich-item-renderer:has(ytd-ad-slot-renderer),
    ytd-rich-item-renderer:has(ytd-in-feed-ad-layout-renderer),
    ytd-rich-section-renderer:has(ytd-statement-banner-renderer),
    #masthead-ad,
    #player-ads,
    #offer-module,
    #panels ytd-ads-engagement-panel-content-renderer,
    ytmusic-mealbar-promo-renderer,
    /* Todo el UI del reproductor de anuncios: barra amarilla, contador,
       botón de saltar, etiquetas y overlays. El módulo se conserva para poder
       seguir detectando y saltando el anuncio por JS. */
    [class*="ytp-ad"]:not(.ytp-ad-module),
    .ytp-ad-progress-list,
    .ytp-ad-progress,
    .ytp-ad-progress-bar,
    .ytp-ad-message-container,
    .ytp-ad-skip-button-container,
    .ytp-ad-overlay-container,
    .ytp-ad-overlay-slot,
    .ytp-ad-player-overlay,
    .ytp-ad-image-overlay,
    .ytp-ad-text-overlay,
    .ytp-ad-survey,
    .ytp-ad-clickable-area,
    .ytp-ad-preview-container,
    .ytp-ad-duration-remaining,
    .ytp-ad-time,
    .ytp-ad-text,
    .ytp-ad-bumper,
    .ytp-ad-interrupt-label,
    .ytp-ad-persistent-progress-bar-container,
    #movie_player.ad-showing .ytp-progress-bar,
    #movie_player.ad-interrupting .ytp-progress-bar {
      display: none !important;
    }
    /* El vídeo del anuncio queda invisible pero sigue en el layout: así se
       puede acelerar/saltar en segundo plano sin que se vea ni la barra. */
    #movie_player.ad-showing video,
    #movie_player.ad-interrupting video,
    .ytp-ad-module video {
      opacity: 0 !important;
      visibility: hidden !important;
      pointer-events: none !important;
    }
  `;

  function installCss() {
    if (document.getElementById("detube-adblock-style")) return;
    const root = document.head || document.documentElement;
    if (!root) return;
    const style = document.createElement("style");
    style.id = "detube-adblock-style";
    style.textContent = AD_CSS;
    root.appendChild(style);
  }
  installCss();

  /* ---------- 3. Saltar / cerrar anuncios ---------- */
  const SKIP_SELECTORS = [
    ".ytp-ad-skip-button",
    ".ytp-ad-skip-button-modern",
    ".ytp-skip-ad-button",
    ".ytp-ad-skip-button-container button",
    ".ytp-ad-survey-answer-button",
  ];
  const CLOSE_SELECTORS = [
    ".ytp-ad-overlay-close-button",
    ".ytp-ad-overlay-close-container button",
    ".ytp-ad-overlay-close-button-modern",
  ];
  const PLAY_SELECTORS = [
    ".ytp-large-play-button",
    ".ytp-play-button",
  ];

  // Contadores de diagnóstico (solo se leen por CDP, no afectan al usuario).
  const stats = (window.__DETUBE_STATS__ = {
    adTicks: 0,
    seekAttempts: 0,
    seekOk: 0,
    skipClicks: 0,
    rateSet: 0,
    firstAdAt: 0,
    lastAdAt: 0,
    resumes: 0,
  });

  function clickFirst(selectors) {
    for (const selector of selectors) {
      const el = document.querySelector(selector);
      if (el instanceof HTMLElement) {
        el.click();
        return true;
      }
    }
    return false;
  }

  /** Fuerza la reproducción del vídeo principal sin depender de un clic del usuario. */
  function forcePlay(player) {
    if (!player) return;
    const video = player.querySelector("video") || document.querySelector("video");
    // El botón grande de "play" es el que YouTube usa tras un corte publicitario.
    const overlay = document.querySelector(".ytp-large-play-button");
    if (overlay instanceof HTMLElement && overlay.getBoundingClientRect().width > 0) {
      try { overlay.click(); } catch (_) {}
    }
    if ((!video || video.paused) && typeof player.playVideo === "function") {
      try { player.playVideo(); } catch (_) {}
    }
  }

  let adMutedState = null;
  let adRateState = null;
  let wasShowingAd = false;

  function killEnforcementDialog() {
    const dialogs = document.querySelectorAll(
      "ytd-enforcement-message-view-model, tp-yt-paper-dialog, ytd-popup-container"
    );
    for (const dialog of dialogs) {
      const text = (dialog.textContent || "").toLowerCase();
      const isAdDialog =
        /ad\s*blocker|bloqueador|adblock|bloqueur|werbung|advertis|pubblicit|реклам|広告/.test(text);
      if (isAdDialog) {
        dialog.remove();
        document.querySelectorAll("tp-yt-iron-overlay-backdrop").forEach((n) => n.remove());
        forcePlay(document.getElementById("movie_player"));
      }
    }
  }

  /** Reanuda el vídeo principal poco después de saltar un anuncio. */
  function resumeAfterAd(player) {
    const delays = [120, 400, 900];
    for (const delay of delays) {
      setTimeout(() => {
        const p = document.getElementById("movie_player") || player;
        const v = p && (p.querySelector("video") || document.querySelector("video"));
        if (p && v && v.paused) forcePlay(p);
      }, delay);
    }
  }

  function tick() {
    installCss();
    killEnforcementDialog();

    const player = document.getElementById("movie_player");
    if (!player) return;

    // Detección ampliada: los mid-roll a veces no ponen la clase "ad-showing"
    // en el reproductor principal, pero sí dejan el módulo de anuncio visible.
    const adOverlay = player.querySelector(
      ".ytp-ad-player-overlay, .ytp-ad-image-overlay, .ytp-ad-text-overlay"
    );
    const adVideo = player.querySelector(".ytp-ad-module video");
    const isAd =
      player.classList.contains("ad-showing") ||
      player.classList.contains("ad-interrupting") ||
      !!(adOverlay && adOverlay.getBoundingClientRect().width > 0) ||
      !!(adVideo && adVideo.getBoundingClientRect().width > 0);
    const video = player.querySelector("video");

    if (isAd) {
      if (!stats.firstAdAt) stats.firstAdAt = Date.now();
      stats.lastAdAt = Date.now();
      stats.adTicks++;
      wasShowingAd = true;
      if (video) {
        if (adMutedState === null) adMutedState = video.muted;
        if (adRateState === null) adRateState = video.playbackRate;
        video.muted = true;
        // 1) Acelerar el anuncio al máximo para que acabe en ~1s aunque YouTube
        //    impida el seek durante sus primeros segundos.
        try { video.playbackRate = 16; stats.rateSet++; } catch (_) {}
        // 2) Avanzar hasta el final. fastSeek ocasiona menos espera en DASH.
        const dur = video.duration;
        if (Number.isFinite(dur) && dur > 0) {
          const target = Math.max(0, dur - 0.05);
          if (video.currentTime < target) {
            stats.seekAttempts++;
            try {
              if (typeof video.fastSeek === "function") video.fastSeek(target);
              else video.currentTime = target;
              stats.seekOk++;
            } catch (_) {
              try { video.currentTime = target; stats.seekOk++; } catch (_) {}
            }
          }
        }
        try { video.play(); } catch (_) {}
        if (clickFirst(SKIP_SELECTORS)) stats.skipClicks++;
        clickFirst(CLOSE_SELECTORS);
      }
    } else {
      if (adMutedState !== null) {
        if (video) video.muted = adMutedState;
        adMutedState = null;
      }
      if (adRateState !== null) {
        if (video) video.playbackRate = adRateState;
        adRateState = null;
      }
      // El anuncio acaba de desaparecer: arranca el vídeo principal automáticamente.
      if (wasShowingAd) {
        wasShowingAd = false;
        stats.resumes++;
        resumeAfterAd(player);
      }
    }
  }

  setInterval(tick, 100);
  document.addEventListener("loadedmetadata", tick, true);
  document.addEventListener("play", tick, true);

})();
