/*
 * De-Tube · ajustes para el WebView de Android.
 *
 * La pantalla completa la resuelve Android de forma nativa
 * (AndroidWebFullscreenController). El pellizco para "llenar la pantalla"
 * (como en la app nativa de YouTube) se aplica aquí SOLO al elemento <video>:
 * así la imagen del vídeo se amplía/recorta para cubrir la pantalla y la barra
 * de progreso y los controles del reproductor se quedan en su sitio y tamaño.
 */
(() => {
  "use strict";
  if (window.__DETUBE_MOBILE__) return;
  window.__DETUBE_MOBILE__ = true;

  const MIN_SCALE = 1;
  // Un solo pellizco: se puede ampliar hasta que el vídeo CUBRE la pantalla
  // (relleno estilo app de YouTube) y ahí se detiene. No se permite seguir
  // ampliando para "ver detalles". Este tope es solo una red de seguridad por
  // si el cálculo del relleno devolviera un valor absurdo.
  const MAX_COVER_SCALE = 4;
  // Margen para decidir el "snap" entre ajuste (fit) y relleno (fill).
  // Bajo a propósito: un pellizco pequeño debe encajar a relleno, no volver a
  // ajuste y parecer que el gesto ha fallado.
  const SNAP_RATIO = 0.2;

  let activeVideo = null;
  let currentScale = 1;
  let pinchStartDist = 0;
  let pinchStartScale = 1;
  let pinchStartMid = null;
  let panX = 0;
  let panY = 0;
  let pinchStartPanX = 0;
  let pinchStartPanY = 0;
  let pinching = false;
  // Mientras dura un pellizco se bloquean los gestos de YouTube (incluido el
  // que puede interpretar dos dedos como "salir de pantalla completa"). Sigue
  // activo hasta que se levanta el último dedo.
  let pinchGuard = false;
  let suppressClicksUntil = 0;
  const activePointers = new Set();
  // YouTube activa "2x" al mantener pulsado el vídeo. Al empezar un pellizco
  // con un dedo ya apoyado, ese temporizador puede dispararse igualmente y
  // dejar la reproducción acelerada. Se guarda la velocidad "estable" (la que
  // había sin dedos sobre la pantalla) y se restaura si YouTube la cambia.
  let baselineRate = 1;
  let baselineVideo = null;
  let savedPinchRate = null;
  let suppressRateUntil = 0;
  // Velocidad capturada en el instante en que baja el primer dedo. Si el gesto
  // acaba siendo un pellizco (llega el segundo dedo), se restaura siempre esta
  // velocidad, aunque YouTube haya llegado a activar el 2x temporal antes.
  let preGestureRate = null;
  let pendingHoldRateTimer = 0;
  let firstPointerDownAt = 0;
  let pendingHoldRate = null;
  let pendingHoldApplyTimer = 0;
  // El aviso de "2x" de m.youtube.com es un elemento propio del reproductor
  // (ytwSpeedmasterTooltipHost / ytp-speedmaster-overlay). Se oculta mientras
  // dura el pellizco y se cancela su temporizador interno de 500 ms.
  let pinchChromeTimer = 0;
  let rateClampFrame = 0;
  let internalSpeedmasterEvent = false;
  let lastTouchPoint = { x: 0, y: 0 };
  const SPEEDMASTER_SELECTORS = [
    ".ytp-speedmaster-overlay",
    ".ytwSpeedmasterTooltipHost",
    ".ytwSpeedmasterTooltipLabel",
    "speedmaster-tooltip",
    "[class*='SpeedmasterTooltip']",
  ];

  function isFullscreen() {
    return !!document.fullscreenElement ||
      !!document.querySelector(".ytp-fullscreen, .fullscreen, .player-fullscreen");
  }

  function getVideo() {
    // En fullscreen el vídeo activo es el del reproductor.
    const fs = document.fullscreenElement;
    if (fs) {
      const v = fs.querySelector?.("video");
      if (v) return v;
    }
    // Fallback: el vídeo más grande visible.
    let best = null;
    let bestArea = 0;
    for (const v of document.querySelectorAll("video")) {
      const r = v.getBoundingClientRect();
      const area = r.width * r.height;
      if (area > bestArea) {
        bestArea = area;
        best = v;
      }
    }
    return best;
  }

  const ZOOM_PROPERTIES = ["transform", "transform-origin", "will-change"];

  // Caché de lo que hemos aplicado a cada <video>. Sirve para no reescribir el
  // estilo cuando YouTube lo toca: escribir siempre el mismo `transform` haría
  // que el MutationObserver se disparase en bucle y el compositor se quedase
  // sin pintar fotogramas (imagen negra).
  const zoomStyleState = new WeakMap();

  function removeZoomStyles(video) {
    if (!video) return;
    for (const property of ZOOM_PROPERTIES) {
      if (video.style.getPropertyValue(property)) {
        video.style.removeProperty(property);
      }
    }
    zoomStyleState.delete(video);
  }

  function clearVideoZoom(video) {
    if (!video) return;
    removeZoomStyles(video);
    if (activeVideo === video) {
      activeVideo = null;
      currentScale = 1;
      panX = 0;
      panY = 0;
      baseW = 0;
      baseH = 0;
      if (zoomObserver) { zoomObserver.disconnect(); zoomObserver = null; }
      observedVideo = null;
    }
  }

  function clearZoom() {
    for (const video of document.querySelectorAll("video")) {
      removeZoomStyles(video);
    }
    activeVideo = null;
    currentScale = 1;
    panX = 0;
    panY = 0;
    baseW = 0;
    baseH = 0;
    pinching = false;
    pinchGuard = false;
    pinchStartDist = 0;
    pinchStartMid = null;
    stopRateClamp();
    if (pinchChromeTimer) {
      clearTimeout(pinchChromeTimer);
      pinchChromeTimer = 0;
    }
    setPinchChromeHidden(false);
    if (zoomObserver) { zoomObserver.disconnect(); zoomObserver = null; }
    observedVideo = null;
  }

  let baseW = 0;
  let baseH = 0;
  let baseLeft = 0;
  let baseTop = 0;
  let zoomObserver = null;
  let observedVideo = null;

  function ensureBase(video) {
    if (!video) return;
    const r = video.getBoundingClientRect();
    // currentScale is 1 when base is captured.
    baseW = r.width || baseW;
    baseH = r.height || baseH;
    baseLeft = r.left;
    baseTop = r.top;
  }

  function clampPan(video, scale, x, y) {
    if (!video || scale <= 1) return { x: 0, y: 0 };
    const bw = baseW || (video.getBoundingClientRect().width / scale);
    const bh = baseH || (video.getBoundingClientRect().height / scale);

    // Contenedor visible (reproductor en fullscreen): limita el paneo para que
    // el vídeo ampliado siempre cubra la pantalla y no queden bandas negras.
    const player =
      video.closest("#movie_player, .html5-video-player, ytm-player, .player-container") ||
      video.parentElement;
    const pr = (player && player.getBoundingClientRect()) || { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
    const containerW = pr.width || window.innerWidth;
    const containerH = pr.height || window.innerHeight;
    const containerLeft = pr.left || 0;
    const containerTop = pr.top || 0;

    const scaledW = bw * scale;
    const scaledH = bh * scale;
    const baseCx = baseLeft + bw / 2;
    const baseCy = baseTop + bh / 2;
    const minLeft = containerLeft + containerW - scaledW;
    const maxLeft = containerLeft;
    const minTop = containerTop + containerH - scaledH;
    const maxTop = containerTop;

    let cx = baseCx + x;
    let cy = baseCy + y;

    if (scaledW <= containerW) {
      cx = containerLeft + containerW / 2;
    } else {
      const minCx = minLeft + scaledW / 2;
      const maxCx = maxLeft + scaledW / 2;
      cx = Math.min(maxCx, Math.max(minCx, cx));
    }
    if (scaledH <= containerH) {
      cy = containerTop + containerH / 2;
    } else {
      const minCy = minTop + scaledH / 2;
      const maxCy = maxTop + scaledH / 2;
      cy = Math.min(maxCy, Math.max(minCy, cy));
    }

    return { x: cx - baseCx, y: cy - baseCy };
  }

  function desiredTransform() {
    return `translate(${panX.toFixed(2)}px, ${panY.toFixed(2)}px) scale(${currentScale.toFixed(4)})`;
  }

  function applyZoomStyles(video) {
    if (!video) return;
    const style = video.style;
    if (currentScale <= 1.01) {
      removeZoomStyles(video);
      return;
    }

    const transform = desiredTransform();
    const origin = "center center";
    const state = zoomStyleState.get(video);
    const appliedTransform = style.getPropertyValue("transform");
    const appliedOrigin = style.getPropertyValue("transform-origin");

    // Si YouTube no ha tocado nada desde la última vez, no se reescribe: así el
    // observer no se retroalimenta y la superficie de vídeo no parpadea.
    if (
      state &&
      state.transform === transform &&
      state.origin === origin &&
      appliedTransform === state.appliedTransform &&
      appliedOrigin === state.appliedOrigin
    ) {
      return;
    }

    if (appliedOrigin !== origin) {
      style.setProperty("transform-origin", origin, "important");
    }
    if (appliedTransform !== transform) {
      // Solo transformación: la caja del <video> no cambia de tamaño, así que el
      // WebView no reconstruye su superficie de vídeo (eso causaba fotogramas
      // negros al pellizcar). El recorte lo hace el reproductor.
      style.setProperty("transform", transform, "important");
    }

    zoomStyleState.set(video, {
      transform,
      origin,
      appliedTransform: style.getPropertyValue("transform"),
      appliedOrigin: style.getPropertyValue("transform-origin"),
    });
  }

  function syncZoomStyle(video) {
    if (!video) return;
    applyZoomStyles(video);
  }

  function observeVideo(video) {
    if (observedVideo === video) return;
    if (zoomObserver) {
      zoomObserver.disconnect();
      zoomObserver = null;
    }
    observedVideo = video || null;
    if (!video || typeof MutationObserver === "undefined") return;
    zoomObserver = new MutationObserver(() => {
      if (pinching) return;
      if (!isFullscreen() || currentScale <= 1.01) return;
      if (activeVideo !== video) return;
      // YouTube reescribe el estilo del <video>; si borra nuestra
      // transformación, se vuelve a aplicar el encuadre elegido.
      syncZoomStyle(video);
    });
    zoomObserver.observe(video, { attributes: true, attributeFilter: ["style", "class"] });
  }

  function applyScale(video, scale, x = panX, y = panY) {
    if (!video) return;
    if (baseW <= 0 || baseH <= 0) ensureBase(video);
    // El máximo es el relleno: un pellizco nunca amplía más de lo que cubre
    // la pantalla. Así no se puede hacer "zoom de detalle".
    const maxScale = Math.max(MIN_SCALE, coverScale(video));
    currentScale = Math.min(maxScale, Math.max(MIN_SCALE, scale));
    activeVideo = video;
    observeVideo(video);
    if (currentScale <= 1.01) {
      currentScale = 1;
      panX = 0;
      panY = 0;
      applyZoomStyles(video);
    } else {
      const p = clampPan(video, currentScale, x, y);
      panX = p.x;
      panY = p.y;
      applyZoomStyles(video);
    }
  }

  // Factor para que el vídeo cubra por completo su contenedor (relleno/cover).
  function coverScale(video) {
    if (!video) return 1;
    const r = video.getBoundingClientRect();
    // Rectángulo "base" (sin el scale actual).
    const bw = baseW > 0 ? baseW : r.width / (currentScale || 1);
    const bh = baseH > 0 ? baseH : r.height / (currentScale || 1);
    if (bw <= 0 || bh <= 0) return 1;

    // Contenedor visible: el reproductor a pantalla completa.
    const player =
      video.closest("#movie_player, .html5-video-player, ytm-player, .player-container") ||
      video.parentElement;
    const pr = (player && player.getBoundingClientRect()) || { width: window.innerWidth, height: window.innerHeight };
    const cw = pr.width || window.innerWidth;
    const ch = pr.height || window.innerHeight;

    // Si ya cubre, no forzar más de 1.
    const needed = Math.max(cw / bw, ch / bh);
    return Math.min(MAX_COVER_SCALE, Math.max(MIN_SCALE, needed));
  }

  function distance(t1, t2) {
    const dx = t1.clientX - t2.clientX;
    const dy = t1.clientY - t2.clientY;
    return Math.hypot(dx, dy);
  }

  function midpoint(t1, t2) {
    return { x: (t1.clientX + t2.clientX) / 2, y: (t1.clientY + t2.clientY) / 2 };
  }

  /** Bloquea el evento para que YouTube no lo interprete como su propio gesto. */
  function swallow(e) {
    if (!e) return;
    if (e.cancelable) {
      try { e.preventDefault(); } catch (_) {}
    }
    try { e.stopImmediatePropagation(); } catch (_) {}
  }

  function installPinchChromeStyle() {
    if (document.getElementById("detube-pinch-chrome")) return;
    const style = document.createElement("style");
    style.id = "detube-pinch-chrome";
    style.textContent =
      SPEEDMASTER_SELECTORS.map((selector) => `html.detube-pinching ${selector}`).join(",\n") +
      " { display: none !important; visibility: hidden !important; opacity: 0 !important; }";
    (document.head || document.documentElement).appendChild(style);
  }

  function setPinchChromeHidden(hidden) {
    const root = document.documentElement;
    if (!root) return;
    root.classList.toggle("detube-pinching", !!hidden);
  }

  function speedmasterCancelTarget() {
    return (
      document.querySelector("#player-control-overlay") ||
      document.querySelector(".player-controls-background") ||
      document.querySelector(".player-controls-middle") ||
      document.querySelector(".fullscreen-controls") ||
      document.querySelector("#movie_player")
    );
  }

  /**
   * Pide a YouTube que cancele su "mantener para 2x".
   *
   * En m.youtube.com el temporizador de 500 ms y el aviso de 2x se apagan con
   * su propio manejador de touchend (limpia el timer, quita `Ie` y restaura la
   * velocidad). Como el pellizco bloquea los eventos reales, se le envía un
   * touchend sintético que no burbujea: así se ejecuta su limpieza sin que el
   * gesto llegue a sus manejadores de swipe/seek/pantalla completa.
   */
  function cancelSpeedmasterHold() {
    if (internalSpeedmasterEvent) return;
    const target = speedmasterCancelTarget();
    if (!target) return;

    let event = null;
    try {
      const touch = new Touch({
        identifier: 9001,
        target,
        clientX: lastTouchPoint.x,
        clientY: lastTouchPoint.y,
        pageX: lastTouchPoint.x + (window.scrollX || 0),
        pageY: lastTouchPoint.y + (window.scrollY || 0),
        screenX: lastTouchPoint.x,
        screenY: lastTouchPoint.y,
        radiusX: 1,
        radiusY: 1,
        rotationAngle: 0,
        force: 1,
      });
      event = new TouchEvent("touchend", {
        bubbles: false,
        cancelable: true,
        composed: false,
        view: window,
        touches: [],
        targetTouches: [],
        changedTouches: [touch],
      });
    } catch (_) {
      // WebView sin constructor de TouchEvent: el manejador de YouTube solo
      // necesita el tipo de evento para limpiar su estado.
      try {
        event = new Event("touchend", { bubbles: false, cancelable: true });
      } catch (_) {
        return;
      }
    }

    internalSpeedmasterEvent = true;
    try {
      target.dispatchEvent(event);
    } catch (_) {
    } finally {
      internalSpeedmasterEvent = false;
    }
  }

  /** Oculta el aviso de 2x y cancela cualquier activación pendiente. */
  function hidePinchChrome() {
    if (pinchChromeTimer) {
      clearTimeout(pinchChromeTimer);
      pinchChromeTimer = 0;
    }
    setPinchChromeHidden(true);
    cancelSpeedmasterHold();
    // Si YouTube hubiese vuelto a programar el aviso con el segundo dedo, se
    // vuelve a cancelar dentro de su ventana de activación (500 ms).
    setTimeout(() => {
      if (pinching || pinchGuard || activePointers.size >= 2) cancelSpeedmasterHold();
    }, 80);
    setTimeout(() => {
      if (pinching || pinchGuard || activePointers.size >= 2) cancelSpeedmasterHold();
    }, 300);
  }

  /** Deja de ocultar el aviso cuando el gesto ya ha terminado del todo. */
  function restorePinchChromeSoon() {
    if (pinchChromeTimer) clearTimeout(pinchChromeTimer);
    pinchChromeTimer = setTimeout(() => {
      pinchChromeTimer = 0;
      if (pinching || pinchGuard) return;
      setPinchChromeHidden(false);
    }, 350);
  }

  // Mientras dura el pellizco se vigila la velocidad en cada fotograma. El
  // evento ratechange puede llegar uno o dos fotogramas tarde; este clamp
  // impide que el vídeo se acelere de verdad aunque el 2x se cuele.
  function rateClampStep() {
    rateClampFrame = 0;
    if (!pinching && !pinchGuard) return;
    const video = activeVideo || getVideo();
    if (
      video &&
      savedPinchRate !== null &&
      !isAdPlaying(video) &&
      Math.abs(video.playbackRate - savedPinchRate) > 0.01
    ) {
      try { video.playbackRate = savedPinchRate; } catch (_) {}
    }
    rateClampFrame = requestAnimationFrame(rateClampStep);
  }

  function startRateClamp() {
    if (!rateClampFrame) rateClampFrame = requestAnimationFrame(rateClampStep);
  }

  function stopRateClamp() {
    if (rateClampFrame) {
      cancelAnimationFrame(rateClampFrame);
      rateClampFrame = 0;
    }
  }

  function isAdPlaying(video) {
    const player = video && video.closest && video.closest("#movie_player");
    return !!player && (
      player.classList.contains("ad-showing") ||
      player.classList.contains("ad-interrupting") ||
      player.classList.contains("detube-ad")
    );
  }

  /** Guarda la velocidad estable sin contar el 2x temporal de "mantener". */
  function noteStableRate(video, force = false) {
    if (!video) return;
    if (!force && (pinching || pinchGuard || activePointers.size > 0)) return;
    const rate = video.playbackRate;
    if (Number.isFinite(rate) && rate > 0) {
      baselineRate = rate;
      baselineVideo = video;
    }
  }

  function rememberPinchRate(video) {
    if (!video) return;
    if (savedPinchRate === null) {
      const current = video && Number.isFinite(video.playbackRate) ? video.playbackRate : 1;
      const stable =
        baselineVideo === video && Number.isFinite(baselineRate) && baselineRate > 0
          ? baselineRate
          : current;
      // Si el 2x de "mantener" ya se disparó con un solo dedo, usar la velocidad
      // capturada antes del gesto, no la velocidad inflada.
      const pre =
        preGestureRate !== null && Number.isFinite(preGestureRate) && preGestureRate > 0
          ? preGestureRate
          : null;
      savedPinchRate = pre !== null ? pre : (Number.isFinite(stable) && stable > 0 ? stable : 1);
    }
    suppressRateUntil = performance.now() + 1600;
  }

  function restorePinchRate(video) {
    if (!video || savedPinchRate === null) return;
    if (isAdPlaying(video)) return;
    if (Math.abs(video.playbackRate - savedPinchRate) <= 0.01) return;
    try { video.playbackRate = savedPinchRate; } catch (_) {}
  }

  function clearPinchRateGuard() {
    preGestureRate = null;
    savedPinchRate = null;
    suppressRateUntil = 0;
    firstPointerDownAt = 0;
    stopRateClamp();
    if (pendingHoldRateTimer) {
      clearTimeout(pendingHoldRateTimer);
      pendingHoldRateTimer = 0;
    }
    clearPendingHoldRate();
  }

  function clearPendingHoldRate() {
    pendingHoldRate = null;
    if (pendingHoldApplyTimer) {
      clearTimeout(pendingHoldApplyTimer);
      pendingHoldApplyTimer = 0;
    }
  }

  /** Restaura también un poco después: YouTube puede reaplicar el 2x al soltar. */
  function scheduleRateRestore(video) {
    if (!video) return;
    restorePinchRate(video);
    for (const delay of [100, 300, 700, 1200]) {
      setTimeout(() => restorePinchRate(video), delay);
    }
  }

  function beginPinch(e) {
    const video = getVideo();
    if (!video) return false;
    rememberPinchRate(video);
    pinching = true;
    pinchGuard = true;
    hidePinchChrome();
    startRateClamp();
    activeVideo = video;
    pinchStartDist = distance(e.touches[0], e.touches[1]);
    pinchStartScale = currentScale || 1;
    pinchStartMid = midpoint(e.touches[0], e.touches[1]);
    lastTouchPoint = { x: pinchStartMid.x, y: pinchStartMid.y };
    pinchStartPanX = panX;
    pinchStartPanY = panY;
    // Si el 2x de "mantener pulsado" se activó antes de detectar el segundo
    // dedo, se revierte ya (no esperar al primer touchmove).
    restorePinchRate(video);
    return true;
  }

  function finishPinch() {
    const video = activeVideo || getVideo();
    if (!video) return;
    scheduleRateRestore(video);
    if (!isFullscreen()) {
      clearZoom();
      return;
    }

    const fill = coverScale(video);
    // Un solo paso: o vuelve a ajuste, o encaja exactamente al relleno que
    // cubre la pantalla. Nunca se queda en un zoom intermedio ni supera el
    // relleno.
    if (fill <= 1.02 || currentScale <= 1.02) {
      applyScale(video, 1, 0, 0);
      return;
    }
    const mid = 1 + (fill - 1) * SNAP_RATIO;
    applyScale(video, currentScale >= mid ? fill : 1, 0, 0);
  }

  function onTouchStart(e) {
    if (internalSpeedmasterEvent) return;
    if (!isFullscreen()) return;
    const point = e.touches && e.touches[0];
    if (point) lastTouchPoint = { x: point.clientX, y: point.clientY };
    if (e.touches.length >= 2) {
      if (!pinching) beginPinch(e);
      pinchGuard = true;
      hidePinchChrome();
      startRateClamp();
      swallow(e);
    } else if (pinchGuard) {
      // Dedo residual del pellizco: no debe llegar a YouTube.
      swallow(e);
    }
  }

  function onTouchMove(e) {
    if (internalSpeedmasterEvent) return;
    if (!pinchGuard) return;
    if (pinching && e.touches.length >= 2) {
      const video = activeVideo || getVideo();
      if (video && isFullscreen() && pinchStartDist > 0) {
        const dist = distance(e.touches[0], e.touches[1]);
        const next = pinchStartScale * (dist / pinchStartDist);
        const mid = midpoint(e.touches[0], e.touches[1]);
        lastTouchPoint = { x: mid.x, y: mid.y };
        const dx = pinchStartMid ? mid.x - pinchStartMid.x : 0;
        const dy = pinchStartMid ? mid.y - pinchStartMid.y : 0;
        applyScale(video, next, pinchStartPanX + dx, pinchStartPanY + dy);
        restorePinchRate(video);
      }
    }
    swallow(e);
  }

  function onTouchEnd(e) {
    if (internalSpeedmasterEvent) return;
    if (!pinchGuard) return;
    if (pinching && e.touches.length < 2) {
      pinching = false;
      finishPinch();
    }
    if (e.touches.length === 0) {
      pinchGuard = false;
      // El touchend real no llega a YouTube: se le manda el sintético para que
      // apague su temporizador/aviso de 2x antes de retirar el ocultado.
      cancelSpeedmasterHold();
      stopRateClamp();
      restorePinchChromeSoon();
      // Un pellizco no debe acabar en un clic sintético que toque controles.
      suppressClicksUntil = performance.now() + 450;
      scheduleRateRestore(activeVideo || getVideo());
      // Una vez restaurado, liberar el estado para no "congelar" la velocidad.
      setTimeout(() => {
        if (activePointers.size === 0) clearPinchRateGuard();
      }, 1300);
    }
    swallow(e);
  }

  // Los eventos pointer llegan antes que los touch. En cuanto hay un segundo
  // dedo se bloquean para YouTube, pero se deja que el navegador genere el
  // touchstart con el que empieza nuestro pellizco.
  //
  // Es importante bloquear también pointermove/pointerup: si YouTube recibe
  // el arrastre de uno de los dedos puede interpretarlo como su gesto de
  // "deslizar hacia abajo" y salir de pantalla completa en mitad del pellizco.
  function onPointerDown(e) {
    if (internalSpeedmasterEvent) return;
    if (e.pointerType !== "touch") return;
    lastTouchPoint = { x: e.clientX, y: e.clientY };
    if (activePointers.size === 0) {
      // Primer dedo: guardar la velocidad "real" antes de que YouTube active su
      // 2x por mantener pulsado. Solo se usa si este gesto acaba en pellizco.
      const video = getVideo();
      firstPointerDownAt = performance.now();
      clearPendingHoldRate();
      if (video && !isAdPlaying(video)) {
        const current = Number.isFinite(video.playbackRate) ? video.playbackRate : 1;
        const stable =
          baselineVideo === video && Number.isFinite(baselineRate) && baselineRate > 0
            ? baselineRate
            : current;
        preGestureRate = stable;
      }
    }
    activePointers.add(e.pointerId);
    if (isFullscreen() && activePointers.size >= 2) {
      pinchGuard = true;
      // Captura temprana: el 2x de "mantener pulsado" puede haberse activado
      // mientras solo había un dedo apoyado. Se restaura antes de que se note.
      hidePinchChrome();
      startRateClamp();
      rememberPinchRate(activeVideo || getVideo());
      restorePinchRate(activeVideo || getVideo());
      // YouTube a veces aplica el 2x unos ms después: volver a restaurar.
      clearTimeout(pendingHoldRateTimer);
      pendingHoldRateTimer = setTimeout(() => {
        pendingHoldRateTimer = 0;
        restorePinchRate(activeVideo || getVideo());
      }, 260);
      swallow(e);
    }
  }

  function onPointerMove(e) {
    if (internalSpeedmasterEvent) return;
    if (e.pointerType !== "touch") return;
    if (pinchGuard) swallow(e);
  }

  function onPointerEnd(e) {
    if (internalSpeedmasterEvent) return;
    if (e.pointerType !== "touch") return;
    if (pinchGuard) swallow(e);
    activePointers.delete(e.pointerId);
    if (activePointers.size === 0) {
      // Gesto terminado (pellizco o toque normal): liberar el estado de velocidad.
      // Un toque largo real ya habrá pasado su ventana de 2x sin ser bloqueado.
      if (pinchGuard) {
        setTimeout(() => {
          if (activePointers.size === 0) {
            pinchGuard = false;
            pinching = false;
            cancelSpeedmasterHold();
            stopRateClamp();
            restorePinchChromeSoon();
            clearPinchRateGuard();
          }
        }, 80);
      } else {
        clearPinchRateGuard();
      }
    }
  }

  function suppressGestureClick(e) {
    if (performance.now() < suppressClicksUntil) swallow(e);
  }

  // Escucha en captura para actuar antes que la página; los toques de un dedo
  // siguen llegando a YouTube con normalidad.
  document.addEventListener("touchstart", onTouchStart, { capture: true, passive: false });
  document.addEventListener("touchmove", onTouchMove, { capture: true, passive: false });
  document.addEventListener("touchend", onTouchEnd, { capture: true, passive: false });
  document.addEventListener("touchcancel", onTouchEnd, { capture: true, passive: false });
  document.addEventListener("pointerdown", onPointerDown, true);
  document.addEventListener("pointermove", onPointerMove, true);
  document.addEventListener("pointerup", onPointerEnd, true);
  document.addEventListener("pointercancel", onPointerEnd, true);
  // El 2x de "mantener pulsado" cambia playbackRate mientras hay un dedo
  // apoyado. Durante el pellizco se deshace ese cambio y, fuera de él, se
  // recuerda la velocidad estable elegida por el usuario.
  // Para un "mantener pulsado" real (un solo dedo), el 2x se aplica 220 ms
  // después en cuanto soltamos la protección del pellizco.
  document.addEventListener("ratechange", (e) => {
    const video = e.target;
    if (!video || video.tagName !== "VIDEO") return;

    // Durante un pellizco (o justo después) cualquier cambio de velocidad es el
    // 2x de "mantener pulsado" filtrándose: se revierte.
    if (pinching || pinchGuard || performance.now() < suppressRateUntil) {
      if (pinching || pinchGuard) setPinchChromeHidden(true);
      restorePinchRate(video);
      return;
    }

    // Un dedo ya apoyado: puede ser el inicio de un pellizco o un "mantener
    // pulsado" real. Se revierte el cambio al momento (para que no se vea el
    // flash de 2x) y se aplaza: si llega el segundo dedo era un pellizco; si no,
    // se reaplica la velocidad pedida (hold-to-2x real).
    if (activePointers.size === 1 && !isAdPlaying(video)) {
      const desired = video.playbackRate;
      rememberPinchRate(video);
      restorePinchRate(video);
      if (preGestureRate !== null && Math.abs(desired - preGestureRate) > 0.01) {
        pendingHoldRate = desired;
        clearTimeout(pendingHoldApplyTimer);
        pendingHoldApplyTimer = setTimeout(() => {
          pendingHoldApplyTimer = 0;
          const v = activeVideo || getVideo();
          // Solo aplicar si sigue siendo un gesto de un dedo (hold real), no pellizco.
          if (!v || activePointers.size !== 1 || pinchGuard || pinching) return;
          if (isAdPlaying(v)) return;
          try {
            suppressRateUntil = 0;
            preGestureRate = null;
            savedPinchRate = null;
            v.playbackRate = pendingHoldRate;
            baselineRate = pendingHoldRate;
            baselineVideo = v;
          } catch (_) {}
          pendingHoldRate = null;
        }, 220);
      }
      return;
    }

    noteStableRate(video);
  }, true);
  document.addEventListener("loadedmetadata", (e) => {
    const video = e.target;
    if (video && video.tagName === "VIDEO") noteStableRate(video, true);
  }, true);
  document.addEventListener("play", (e) => {
    const video = e.target;
    if (video && video.tagName === "VIDEO") noteStableRate(video, true);
  }, true);
  document.addEventListener("click", suppressGestureClick, true);
  document.addEventListener("dblclick", suppressGestureClick, true);
  window.addEventListener("blur", () => {
    activePointers.clear();
    pinching = false;
    pinchGuard = false;
    cancelSpeedmasterHold();
    stopRateClamp();
    restorePinchChromeSoon();
    clearPinchRateGuard();
  }, true);

  function resetIfNeeded() {
    if (!isFullscreen()) clearZoom();
  }

  // Tras girar, el WebView puede quedarse con el último fotograma (o en negro)
  // hasta que llega una entrada. Un desplazamiento de un píxel y volver fuerza
  // un fotograma nuevo sin que se note.
  let repaintTimer = 0;
  function scheduleRepaint() {
    clearTimeout(repaintTimer);
    repaintTimer = setTimeout(() => {
      try {
        const x = window.scrollX || 0;
        const y = window.scrollY || 0;
        window.scrollTo(x, y + 1);
        window.scrollTo(x, y);
      } catch (_) {}
    }, 180);
  }

  document.addEventListener("fullscreenchange", () => {
    // Al entrar o salir, volver siempre al encuadre original.
    clearZoom();
    scheduleRepaint();
  }, true);
  window.addEventListener("orientationchange", () => {
    clearZoom();
    scheduleRepaint();
  }, true);
  window.addEventListener("resize", scheduleRepaint, true);
  document.addEventListener("loadedmetadata", (e) => {
    // Vídeo nuevo: sin zoom heredado.
    const t = e.target;
    if (t && t.tagName === "VIDEO") clearVideoZoom(t);
  }, true);

  // Seguridad: si se sale de fullscreen por cualquier vía, limpia.
  installPinchChromeStyle();
  setInterval(resetIfNeeded, 1500);
})();
