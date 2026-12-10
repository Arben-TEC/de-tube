/*
 * De-Tube · userscript inyectado en el WebView de YouTube.
 * Se ejecuta antes que el JS de la página en cada navegación.
 *
 * Prioridades: bloquear sin romper la reproducción y sin cargar el hilo
 * principal. Todo lo que se ejecuta en cada tick es barato (classList y unas
 * pocas búsquedas locales); el trabajo pesado se hace una sola vez.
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

  /* ---------- 1b. Bloquear la red de anuncios ---------- */
  // No se reescribe /youtubei/v1/player: clonar y parsear cientos de KB en cada
  // vídeo añadía latencia. Los anuncios mid-roll se saltan en la sección 3.
  const AD_ENDPOINT_RE = /youtubei\/v1\/(get_ad|getad|ads|player_ad|getAdPlacements)/i;

  try {
    const nativeFetch = window.fetch;
    if (typeof nativeFetch === "function") {
      window.fetch = function (...args) {
        try {
          const raw = args[0];
          const url = typeof raw === "string" ? raw : (raw && raw.url) || "";
          if (AD_ENDPOINT_RE.test(url)) {
            // Petición de anuncio: respuesta vacía y válida, sin tocar la red.
            return Promise.resolve(
              new Response("{}", {
                status: 200,
                statusText: "OK",
                headers: { "Content-Type": "application/json" },
              })
            );
          }
        } catch (_) {}
        return nativeFetch.apply(this, args);
      };
    }
  } catch (_) {}

  // Algunos anuncios llegan por XHR: se abortan justo antes de enviarse.
  try {
    const nativeOpen = XMLHttpRequest.prototype.open;
    const nativeSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (method, url, ...rest) {
      this.__detubeIsAd = AD_ENDPOINT_RE.test(String(url));
      return nativeOpen.call(this, method, url, ...rest);
    };
    XMLHttpRequest.prototype.send = function (...args) {
      if (this.__detubeIsAd) {
        try { this.abort(); } catch (_) {}
        return;
      }
      return nativeSend.apply(this, args);
    };
  } catch (_) {}

  /* ---------- 2. CSS antianuncios ---------- */
  // Los selectores `:has()` y los `[class*=...]` globales obligan a recalcular
  // estilos de todo el documento en cada mutación. Aquí se limita el trabajo
  // al reproductor y a los componentes de anuncio conocidos.
  const AD_CSS = `
    /* Etiquetas detectadas por texto durante un anuncio (badge "Ad"). */
    .detube-ad-hidden {
      display: none !important;
    }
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
    ytd-player-legacy-desktop-watch-ads-renderer,
    ytd-ads-engagement-panel-content-renderer,
    ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-ads"],
    #masthead-ad,
    #player-ads,
    #offer-module,
    #panels ytd-ads-engagement-panel-content-renderer,
    ytmusic-mealbar-promo-renderer,
    /* UI del anuncio dentro del reproductor. El módulo se oculta entero; el
       botón de saltar sigue existiendo en el DOM y se pulsa por JS. */
    #movie_player .ytp-ad-module,
    #movie_player .ytp-ad-progress-list,
    #movie_player .ytp-ad-progress,
    #movie_player .ytp-ad-progress-bar,
    #movie_player .ytp-ad-message-container,
    #movie_player .ytp-ad-skip-button-container,
    #movie_player .ytp-ad-overlay-container,
    #movie_player .ytp-ad-overlay-slot,
    #movie_player .ytp-ad-player-overlay,
    #movie_player .ytp-ad-image-overlay,
    #movie_player .ytp-ad-text-overlay,
    #movie_player .ytp-ad-survey,
    #movie_player .ytp-ad-clickable-area,
    #movie_player .ytp-ad-preview-container,
    #movie_player .ytp-ad-duration-remaining,
    #movie_player .ytp-ad-time,
    #movie_player .ytp-ad-text,
    #movie_player .ytp-ad-bumper,
    #movie_player .ytp-ad-interrupt-label,
    #movie_player .ytp-ad-persistent-progress-bar-container,
    #movie_player.ad-showing .ytp-progress-bar,
    #movie_player.ad-interrupting .ytp-progress-bar {
      display: none !important;
    }
    /* El vídeo del anuncio queda invisible pero sigue reproduciéndose: así se
       acelera y se salta sin que se vea ni la barra ni el contador.
       Se oculta SOLO con la clase propia 'detube-ad' (que quitamos siempre al
       terminar) y nunca con display:none: quitar el <video> del layout hacía
       que el WebView soltara su superficie y el vídeo posterior se viera negro
       aunque el audio siguiera. */
    #movie_player.detube-ad video,
    html.detube-ad #movie_player video,
    body.detube-ad #movie_player video {
      opacity: 0 !important;
      pointer-events: none !important;
    }

    /* YouTube móvil (m.youtube.com) */
    ytm-promoted-sparkles-web-renderer,
    ytm-promoted-video-renderer,
    ytm-compact-promoted-video-renderer,
    ytm-companion-slot-renderer,
    ytm-display-ad-renderer,
    ytm-ad-slot-renderer,
    ytm-in-feed-ad-layout-renderer,
    ytm-banner-promo-renderer,
    ytm-statement-banner-renderer,
    ytm-brand-video-shelf-renderer,
    ytm-brand-video-singleton-renderer,
    ytm-mealbar-promo-renderer,
    ad-slot-renderer {
      display: none !important;
    }

    /* Cualquier descendiente del reproductor con clase de anuncio queda
       oculto mientras dura el anuncio. Esto cubre el badge "Ad", la barra
       amarilla y los overlays que YouTube móvil pinta con nombres distintos
       a los de escritorio. Se limita al reproductor y solo durante el
       anuncio para no ocultar controles normales. */
    #movie_player.ad-showing [class*="ad-"],
    #movie_player.ad-interrupting [class*="ad-"],
    #movie_player.detube-ad [class*="ad-"],
    #movie_player.ad-showing [class*="advert"],
    #movie_player.ad-interrupting [class*="advert"],
    #movie_player.detube-ad [class*="advert"],
    #movie_player .ytp-ad-badge,
    #movie_player .ytp-ad-simple-ad-badge,
    #movie_player .ytp-ad-player-overlay-layout,
    #movie_player .ytp-ad-info-hover-text-button,
    #movie_player .ytp-ad-button,
    #movie_player .ytp-ad-feedback-dialog-container,
    #movie_player .ytp-ad-progress-bar-container {
      display: none !important;
    }
    #movie_player.detube-ad video,
    html.detube-ad #movie_player video,
    body.detube-ad #movie_player video {
      opacity: 0 !important;
      pointer-events: none !important;
    }

    /* Mientras se salta un anuncio tampoco debe verse su contador: se ocultan
       los controles (donde vive el tiempo) y se restauran al quitar la clase.
       El botón de saltar sigue en el DOM y se pulsa por JS aunque esté oculto. */
    #movie_player.detube-ad .ytp-chrome-bottom,
    #movie_player.detube-ad .ytp-chrome-top,
    #movie_player.detube-ad .ytp-time-display,
    #movie_player.detube-ad .ytp-time-current,
    #movie_player.detube-ad .ytp-time-duration {
      display: none !important;
    }

    /* Overlays de anuncio de m.youtube que viven fuera del reproductor. */
    ytm-player-ad-badge,
    ytm-player-ad-overlay,
    ytm-ad-badge,
    ytm-ad-overlay,
    ytm-ad-progress-bar,
    ytm-ad-skip-button,
    .ad-badge,
    .advertisement-badge,
    body.detube-ad ytm-player-ad-badge,
    body.detube-ad ytm-player-ad-overlay,
    body.detube-ad ytm-ad-badge,
    body.detube-ad ytm-ad-overlay,
    body.detube-ad .ytp-ad-badge,
    body.detube-ad .ad-badge,
    html.detube-ad ytm-player-ad-badge,
    html.detube-ad ytm-player-ad-overlay,
    html.detube-ad ytm-ad-badge,
    html.detube-ad ytm-ad-overlay,
    html.detube-ad .ytp-ad-badge,
    html.detube-ad .ad-badge {
      display: none !important;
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

  // Etiquetas de anuncio que YouTube móvil pinta como texto suelto ("Ad",
  // "Anuncio", "Ad · 0:12"...) y que no siempre llevan una clase ad-*.
  const AD_LABEL_RE = /^(?:ad|ads|anuncio|anuncios|publicidad|patrocinado|sponsored)(?:\b|[·:•\-–—])/i;

  function setAdMode(on, player) {
    const value = !!on;
    const target = player || playerEl();
    for (const node of [document.documentElement, document.body, target]) {
      if (!node) continue;
      try { node.classList.toggle("detube-ad", value); } catch (_) {}
    }
    if (!value) {
      // Limpieza total: el reproductor puede haber cambiado de elemento y una
      // clase `detube-ad` colgada dejaría el <video> con opacity:0 para
      // siempre (audio sin imagen). Se quita de donde quede.
      try {
        for (const node of document.querySelectorAll(".detube-ad")) {
          node.classList.remove("detube-ad");
        }
      } catch (_) {}
      for (const node of document.querySelectorAll(".detube-ad-hidden")) {
        node.classList.remove("detube-ad-hidden");
      }
    }
  }

  /** Oculta el badge/contador del anuncio aunque no tenga una clase conocida. */
  function hideAdLabels(player) {
    if (!player) return;
    const nodes = player.querySelectorAll(
      "span, div, ytm-formatted-string, yt-formatted-string, button, [aria-label]",
    );
    let scanned = 0;
    for (const el of nodes) {
      if (++scanned > 700) break;
      if (el.childElementCount > 0 && !el.hasAttribute("aria-label")) continue;
      const text = (el.textContent || "").trim();
      const label = (el.getAttribute("aria-label") || "").trim();
      if (
        (text && text.length <= 48 && AD_LABEL_RE.test(text)) ||
        (label && label.length <= 64 && AD_LABEL_RE.test(label))
      ) {
        el.classList.add("detube-ad-hidden");
      }
    }
  }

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
    restarts: 0,
  });

  // Diagnóstico mínimo: solo se emite al empezar/terminar un anuncio o al
  // intentar un avance, nunca en cada tick. En Android aparece en logcat como
  // "Console"; en escritorio, en la consola del WebView.
  const log = (...parts) => {
    try { console.info("[DeTube]", ...parts); } catch (_) {}
  };
  // Solo para pruebas manuales con logcat: imprime el estado del reproductor
  // cada segundo (incluye el id del vídeo, así que debe quedar desactivado).
  const DIAG = false;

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

  /** Reanuda el vídeo principal poco después de saltar un anuncio. */
  function resumeAfterAd(player) {
    const delays = [120, 400, 900];
    for (const delay of delays) {
      setTimeout(() => {
        const p = document.getElementById("movie_player") || player;
        const v = p && (p.querySelector("video") || document.querySelector("video"));
        if (delay === 120) {
          log("content resume", v ? v.currentTime : NaN, "dur", v ? v.duration : NaN);
        }
        if (p && v && v.paused) forcePlay(p);
      }, delay);
    }
  }

  /**
   * El diálogo de "detectamos tu bloqueador" es raro y caro de buscar con
   * textContent sobre todo el documento. Se consulta solo el componente
   * específico (una búsqueda barata que casi siempre devuelve null).
   */
  function killEnforcementDialog() {
    const node = document.querySelector("ytd-enforcement-message-view-model");
    if (!node) return;
    const dialog = node.closest("tp-yt-paper-dialog, ytd-popup-container") || node;
    const text = (dialog.textContent || "").toLowerCase();
    const isAdDialog =
      /ad\s*blocker|bloqueador|adblock|bloqueur|werbung|advertis|pubblicit|рекла́м|広告/.test(text);
    if (!isAdDialog) return;
    dialog.remove();
    document.querySelectorAll("tp-yt-iron-overlay-backdrop").forEach((n) => n.remove());
    forcePlay(document.getElementById("movie_player"));
  }

  /** Quita del feed los huecos que dejan los anuncios ya ocultos por CSS. */
  function cleanFeedAds() {
    const nodes = document.querySelectorAll(
      "ytd-ad-slot-renderer, ytd-in-feed-ad-layout-renderer, ytm-ad-slot-renderer",
    );
    for (const node of nodes) {
      const item = node.closest("ytd-rich-item-renderer, ytd-rich-section-renderer");
      (item || node).remove();
    }
  }

  const playerEl = () => document.getElementById("movie_player");

  let adActive = false;
  let adSeekDone = false;
  let adSeekBlocked = false;
  let adSkipDone = false;
  let adStartedAt = 0;
  let adDuration = NaN;
  let adLastTime = 0;
  let lastAdDuration = NaN;
  let adEndedAt = 0;
  let savedMuted = null;
  let savedRate = null;
  let mainDuration = NaN;
  let wasShowingAd = false;
  let fastTimer = null;
  let tickScheduled = false;
  let observedPlayer = null;
  let playerObserver = null;
  // Reinicio automático cuando un anuncio no se puede saltar.
  const AD_RESTART_MS = 3500;      // tiempo máximo esperando a que el skip surta efecto
  const AD_RESTART_COOLDOWN = 8000; // no reiniciar dos veces seguidas
  const AD_RESTART_MAX = 3;         // como mucho por vídeo
  let adRestartCount = 0;
  let lastAdRestartAt = -Infinity;

  /** Señal fiable de anuncio: clases del reproductor o botón de saltar. */
  function adSignal(player) {
    return (
      player.classList.contains("ad-showing") ||
      player.classList.contains("ad-interrupting") ||
      !!player.querySelector(".ytp-ad-skip-button, .ytp-skip-ad-button")
    );
  }

  function isMainVideo(video) {
    const duration = video.duration;
    return (
      Number.isFinite(duration) &&
      Number.isFinite(mainDuration) &&
      Math.abs(duration - mainDuration) <= 1.5
    );
  }

  /**
   * Duración real del vídeo que se está viendo, según el propio reproductor.
   * Es la señal fiable para distinguir contenido de anuncio: el `<video>` de
   * un anuncio puede ser más largo que el pre-roll anterior y no tener todavía
   * botón de saltar, así que comparar duraciones entre anuncios no sirve.
   * En directos `lengthSeconds` es 0 y se ignora.
   */
  function knownMainDuration(player) {
    try {
      if (player && typeof player.getPlayerResponse === "function") {
        const details = player.getPlayerResponse()?.videoDetails;
        const length = Number(details && details.lengthSeconds);
        if (Number.isFinite(length) && length > 0) return length;
      }
    } catch (_) {}
    try {
      const details = window.ytInitialPlayerResponse?.videoDetails;
      const length = Number(details && details.lengthSeconds);
      if (Number.isFinite(length) && length > 0) return length;
    } catch (_) {}
    return NaN;
  }

  function stopFastTicker() {
    if (fastTimer !== null) {
      clearInterval(fastTimer);
      fastTimer = null;
    }
  }

  function startFastTicker() {
    if (fastTimer !== null) return;
    fastTimer = setInterval(tick, 120);
  }

  /**
   * Garantiza que el <video> principal vuelva a pintar fotogramas tras el
   * anuncio. No se toca display/opacity del propio elemento (eso rompía la
   * superficie en Android); solo se quitan restos y se fuerza un repintado
   * inocuo del WebView.
   */
  function refreshVideoSurface(video) {
    if (!video) return;
    try {
      for (const prop of ["display", "visibility", "opacity", "pointer-events"]) {
        if (video.style.getPropertyValue(prop)) video.style.removeProperty(prop);
      }
      if (video.paused) {
        const p = video.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      }
    } catch (_) {}
    const nudge = () => {
      try {
        window.dispatchEvent(new Event("resize"));
        const x = window.scrollX || 0;
        const y = window.scrollY || 0;
        window.scrollTo(x, y + 1);
        window.scrollTo(x, y);
      } catch (_) {}
    };
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(nudge);
    setTimeout(nudge, 140);
  }

  function endAd(video) {
    if (!adActive) return;
    adActive = false;
    adSeekDone = false;
    adSeekBlocked = false;
    adSkipDone = false;
    adStartedAt = 0;
    adLastTime = 0;
    lastAdDuration = adDuration;
    adEndedAt = performance.now();
    adDuration = NaN;
    setAdMode(false);
    if (video) {
      if (savedMuted !== null) video.muted = savedMuted;
      if (savedRate !== null) {
        try { video.playbackRate = savedRate; } catch (_) {}
      }
      refreshVideoSurface(video);
    }
    log("ad end", lastAdDuration, "rate", video ? video.playbackRate : NaN);
    savedMuted = null;
    savedRate = null;
    stopFastTicker();
  }

  /**
   * Anuncio que no se deja saltar (sin botón, seek bloqueado o duración
   * desconocida): se reinicia la reproducción del vídeo actual. Se limita a
   * unas pocas veces por vídeo para no entrar en bucle.
   */
  function restartVideoIfStuck(player) {
    if (!adActive || adSkipDone) return;
    if (performance.now() - adStartedAt < AD_RESTART_MS) return;
    if (performance.now() - lastAdRestartAt < AD_RESTART_COOLDOWN) return;
    if (adRestartCount >= AD_RESTART_MAX) return;
    lastAdRestartAt = performance.now();
    adRestartCount++;
    const id = currentVideoKey();
    stats.restarts = (stats.restarts || 0) + 1;
    log("ad no skip -> restart", id, adRestartCount);
    try {
      if (id && typeof player.loadVideoById === "function") {
        player.loadVideoById(id, 0);
      } else if (typeof player.seekTo === "function") {
        player.seekTo(0, true);
        player.playVideo();
      } else {
        const v = player.querySelector("video");
        if (v) {
          v.currentTime = 0;
          const p = v.play();
          if (p && typeof p.catch === "function") p.catch(() => {});
        }
      }
    } catch (_) {}
    // Fuerza un nuevo arranque limpio del anuncio en el siguiente tick.
    adSkipDone = false;
    adSeekDone = false;
  }

  /**
   * Avanzar el anuncio a su final. Se llama solo desde `handleAd`, donde ya se
   * confirmó que el elemento es un anuncio, así que es seguro hacer el seek
   * aunque todavía no se conozca la duración del vídeo principal (caso típico
   * del pre-roll al inicio de la reproducción). Antes, sin `mainDuration`, el
   * pre-roll nunca se avanzaba y había que esperar a que acabara.
   */
  function seekAdToEnd(video) {
    const duration = video.duration;
    if (adSeekDone || adSeekBlocked || !Number.isFinite(duration) || duration <= 0.5 || duration > 180) {
      return;
    }
    // Si conocemos el vídeo principal y lo que suena dura lo mismo, es el
    // contenido (clase de anuncio obsoleta): no se toca.
    if (Number.isFinite(mainDuration) && duration >= mainDuration - 10) {
      return;
    }
    const target = duration - 0.1;
    if (video.currentTime >= target - 0.4) {
      adSeekDone = true;
      return;
    }
    stats.seekAttempts++;
    log("ad seek", video.currentTime.toFixed(1), "->", target.toFixed(1), "dur", duration, "main", mainDuration);
    const before = video.currentTime;
    try {
      video.currentTime = target;
      stats.seekOk++;
      adSeekDone = true;
      // Verificar que YouTube no haya ignorado el seek (algunos anuncios lo
      // bloquean). Si no se movió, se marca como no saltables y se deja que
      // `restartVideoIfStuck` reinicie la reproducción.
      if (target - before > 1) {
        setTimeout(() => {
          if (!adActive || adSeekBlocked) return;
          const now = video.currentTime;
          if (now < target - 2) {
            adSeekBlocked = true;
            adSeekDone = false;
            adSkipDone = false;
            log("ad seek blocked", now.toFixed(1), "target", target.toFixed(1));
          }
        }, 350);
      }
    } catch (_) {
      adSeekBlocked = true;
    }
  }

  function handleAd(player, video) {
    const duration = video.duration;
    // Marca de anuncio activa: además de las clases de YouTube, se oculta
    // cualquier badge que aparezca con texto "Ad"/"Anuncio" durante el salto.
    setAdMode(true, player);

    if (!adActive) {
      adActive = true;
      adSeekDone = false;
      adSeekBlocked = false;
      adSkipDone = false;
      adStartedAt = performance.now();
      adDuration = duration;
      adLastTime = Number.isFinite(video.currentTime) ? video.currentTime : 0;
      savedMuted = video.muted;
      savedRate = video.playbackRate;
      wasShowingAd = true;
      stats.adTicks++;
      if (!stats.firstAdAt) stats.firstAdAt = Date.now();
      stats.lastAdAt = Date.now();
      log("ad start", duration, "main", mainDuration);
      startFastTicker();
      hideAdLabels(player);
      // La UI del anuncio puede montarse unos milisegundos después.
      setTimeout(() => hideAdLabels(playerEl()), 120);
      setTimeout(() => hideAdLabels(playerEl()), 400);
    } else {
      const now = Number.isFinite(video.currentTime) ? video.currentTime : 0;
      // Anuncios encadenados: al pasar al siguiente el tiempo del medio vuelve
      // al principio. Hay que detectarlo aunque los dos duren lo mismo (dos
      // pre-roll de 15 s, por ejemplo), porque entonces la duración no cambia
      // y antes se daba el segundo por saltado sin intentarlo.
      const chained = Number.isFinite(adLastTime) && adLastTime - now > 2;
      // La duración del anuncio actual acaba de cargar: se permite otro avance.
      const durationChanged =
        Number.isFinite(duration) &&
        (!Number.isFinite(adDuration) || Math.abs(duration - adDuration) > 1);
      if (chained || durationChanged) {
        adSeekDone = false;
        adSkipDone = false;
        adSeekBlocked = false;
        adStartedAt = performance.now();
        adDuration = duration;
        if (chained) log("ad next", duration);
      }
      adLastTime = now;
    }

    video.muted = true;
    if (video.playbackRate < 8) {
      try { video.playbackRate = 16; stats.rateSet++; } catch (_) {}
    }

    if (clickFirst(SKIP_SELECTORS)) {
      stats.skipClicks++;
      adSkipDone = true;
    }
    clickFirst(CLOSE_SELECTORS);
    seekAdToEnd(video);
    if (adSeekDone) adSkipDone = true;

    // Si el anuncio sigue ahí pese a todo, reiniciar el vídeo.
    restartVideoIfStuck(player);

    try { video.play(); } catch (_) {}
  }

  function tick() {
    const player = playerEl();
    if (!player) return;

    const video = player.querySelector("video");
    if (!video) return;

    // Duración real del vídeo de la página. Es la referencia para no confundir
    // un segundo anuncio (más largo que el primero) con el contenido.
    const metaDuration = knownMainDuration(player);
    if (Number.isFinite(metaDuration)) mainDuration = metaDuration;

    if (adSignal(player) && !isMainVideo(video)) {
      const duration = video.duration;
      const hasSkip = !!player.querySelector(".ytp-ad-skip-button, .ytp-skip-ad-button");
      // Una clase obsoleta puede quedarse pegada al vídeo principal. Los
      // anuncios de YouTube duran minutos como mucho: si el elemento es muy
      // largo y no hay botón de saltar, es contenido, no publicidad.
      if (!(Number.isFinite(duration) && duration > 180 && !hasSkip)) {
        handleAd(player, video);
        return;
      }
    }

    // La clase "ad-showing" puede quedarse un instante cuando el vídeo
    // principal ya está en reproducción: se restaura sin tocar el seek.
    if (adActive) endAd(video);

    const duration = video.duration;
    if (!Number.isFinite(metaDuration) && Number.isFinite(duration) && duration > 0) {
      // Justo después de un anuncio, el elemento <video> puede conservar su
      // duración un instante. No se toma como duración principal para no
      // confundir el vídeo real con otro bloque publicitario.
      const looksLikePreviousAd =
        Number.isFinite(lastAdDuration) &&
        Math.abs(duration - lastAdDuration) <= 1.5 &&
        performance.now() - adEndedAt < 3000;
      if (!looksLikePreviousAd) mainDuration = duration;
    }

    // El anuncio acaba de desaparecer: arranca el vídeo principal automáticamente.
    if (wasShowingAd) {
      wasShowingAd = false;
      stats.resumes++;
      resumeAfterAd(player);
    }
  }

  /** Agrupa las ráfagas de mutaciones de YouTube en un solo tick. */
  function scheduleTick() {
    if (tickScheduled) return;
    tickScheduled = true;
    setTimeout(() => {
      tickScheduled = false;
      tick();
    }, 30);
  }

  function attachPlayerObserver() {
    const player = playerEl();
    if (!player || player === observedPlayer) return;
    if (playerObserver) playerObserver.disconnect();
    playerObserver = new MutationObserver(scheduleTick);
    // Solo la clase del reproductor y las mutaciones de sus hijos directos.
    // Observar todo el subárbol dispararía el callback sin parar.
    playerObserver.observe(player, {
      attributes: true,
      attributeFilter: ["class"],
      childList: true,
    });
    observedPlayer = player;
  }

  // Sondeo lento de seguridad (por si YouTube no cambia la clase) y limpieza
  // del diálogo ant-adblock. Durante un anuncio se usa el ticker rápido.
  let tickCount = 0;
  function safetyTick() {
    tickCount++;
    installCss();
    attachPlayerObserver();
    resetIfVideoChanged();
    tick();
    if (DIAG) logState();
    if (tickCount % 2 === 0) killEnforcementDialog();
    if (tickCount % 5 === 0) cleanFeedAds();
  }
  setInterval(safetyTick, 1000);

  function logState() {
    const player = playerEl();
    const video = player && player.querySelector("video");
    if (!video) return;
    log(
      "state", currentVideoKey(),
      Math.round(video.currentTime), Math.round(video.duration),
      "rate", video.playbackRate,
      "muted", video.muted,
      "paused", video.paused,
      "ad", adActive,
      "main", Number.isFinite(mainDuration) ? Math.round(mainDuration) : "na",
    );
  }

  /**
   * YouTube móvil (ytm-app) no emite `yt-navigate-start`, así que la duración
   * del vídeo anterior nunca se limpiaba. Se detecta el cambio por la URL, que
   * es común a móvil, escritorio y Shorts.
   */
  let lastVideoKey = "";
  function currentVideoKey() {
    const href = location.href;
    const query = href.match(/[?&]v=([^&#]+)/);
    if (query) return query[1];
    const path = href.match(/\/(?:shorts|live)\/([^/?#]+)/);
    return path ? path[1] : "";
  }
  function resetIfVideoChanged() {
    const key = currentVideoKey();
    if (key === lastVideoKey) return;
    lastVideoKey = key;
    resetForNavigation();
  }

  function resetForNavigation() {
    const player = playerEl();
    const video = player && player.querySelector("video");
    log("nav reset", currentVideoKey(), video ? video.duration : NaN);
    if (video && adActive) {
      // Al cambiar de vídeo no se debe arrastrar el 16x ni el silencio del
      // anuncio al contenido nuevo.
      if (savedMuted !== null) video.muted = savedMuted;
      if (savedRate !== null) {
        try { video.playbackRate = savedRate; } catch (_) {}
      }
    }
    mainDuration = NaN;
    adActive = false;
    adSeekDone = false;
    adSeekBlocked = false;
    adSkipDone = false;
    adStartedAt = 0;
    adDuration = NaN;
    adRestartCount = 0;
    lastAdRestartAt = -Infinity;
    wasShowingAd = false;
    savedMuted = null;
    savedRate = null;
    setAdMode(false);
    stopFastTicker();
  }

  document.addEventListener("loadedmetadata", tick, true);
  document.addEventListener("play", tick, true);
  document.addEventListener("yt-navigate-start", resetForNavigation, true);
  document.addEventListener("yt-navigate-finish", () => {
    installCss();
    scheduleTick();
  }, true);
})();
