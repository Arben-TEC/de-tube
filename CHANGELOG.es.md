# Changelog

Todos los cambios importantes del proyecto se documentan aquí.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/)
y el proyecto usa [Versionado Semántico](https://semver.org/lang/es/).

## [Sin publicar]

## [0.1.1] - 2026-12-09

### Añadido

- Presentación bilingüe del proyecto (`PRESENTACION.md` / `PRESENTATION.md`) con capturas reales de la portada, la historia del proyecto, el enfoque «IA para bien» y el modelo de apps gratis a cambio de un café.
- APK de Android fuera de Play Store añadido a la hoja de ruta.
- Hook pre-commit que bloquea archivos prohibidos y patrones de secretos de alta confianza, además de un flujo de seguridad en GitHub Actions con gitleaks, `npm audit` y `cargo audit`.
- Herramientas de compilación Android: `npm run android:setup` vuelve a aplicar el código nativo de pantalla completa y de borde a borde y los ajustes de Gradle tras regenerar `gen/`, más una guía bilingüe de Android con compilación, firma y emuladores.
- Pantalla completa nativa de Android que llena la pantalla, gira a horizontal y restaura la orientación anterior al salir.
- En Android, pellizco para llenar la pantalla completa que escala solo la capa del vídeo (como la app nativa de YouTube), manteniendo en su sitio la barra de progreso y los controles; encaje entre ajuste y relleno, con zoom extra para ver detalle.
- En Android la app abre directamente en `https://m.youtube.com/`, sin la portada local, igual que la app nativa de YouTube.
- El icono del launcher de Android usa ahora el mismo arte de De-Tube que el `.exe` de Windows.

### Cambiado

- En Android, volver atrás se deja solo al gesto del sistema y a los controles del reproductor; se quitaron los botones propios de la cabecera y de pantalla completa.
- El bloqueo de anuncios ya no clona ni reescribe cada respuesta de `/youtubei/v1/player`; los anuncios intermedios se siguen saltando desde el bucle del reproductor. Esto elimina el principal coste de carga en Android.
- El bucle antianuncios agrupa las mutaciones del DOM, usa selectores baratos limitados al reproductor y solo revisa el diálogo de bloqueo cada 2 segundos. La limpieza del feed corre cada 5 segundos.
- Los anuncios intermedios solo se avanzan hasta el final cuando su duración es menor que la del vídeo principal; si no, se reproducen a 16x y se pulsan «saltar», de modo que buscar hacia delante nunca puede comerse parte del vídeo real.
- El APK de release de Android va firmado con la clave de depuración para poder instalarlo a mano fuera de Play Store.

### Corregido

- El contenido de Android ya no se dibuja bajo la barra de estado, la barra de navegación ni el recorte de la cámara: los insets del sistema se aplican como márgenes del WebView, así que tanto la portada local como `m.youtube.com` respetan la zona segura y el viewport interno se encoge de verdad.
- En `m.youtube.com` el cambio de vídeo se detecta por la URL porque `yt-navigate-start` no se emite; así se limpian la duración y el estado del anuncio anterior y buscar hacia delante ya no puede comerse contenido real.
- La pantalla completa de Android ya no se rechaza: `onShowCustomView`/`onHideCustomView` montan el reproductor sobre la app y ocultan las barras del sistema.
- El reproductor a pantalla completa usa un marco `MATCH_PARENT` real y ya no hereda el antiguo contenedor de zoom por pellizco, que provocaba el zoom raro y las bandas negras.
- El zoom por pellizco a pantalla completa escala solo el vídeo (no toda la página), así que la barra de progreso y los controles se quedan en su sitio y el nivel elegido se conserva en vez de volver al inicial.
- Salir de la pantalla completa con el gesto atrás del sistema o con los controles del reproductor ya no deja la app bloqueada, y al salir vuelve automáticamente a vertical.
- El pellizco de dos dedos ya no filtra arrastres de puntero a YouTube, así que un gesto impreciso no dispara su deslizamiento de salir de pantalla completa.
- El 2x temporal que YouTube activa al mantener pulsado ahora se cancela dentro del pellizco: se limpia el temporizador interno de 500 ms del reproductor, se oculta su aviso de 2x durante el gesto y se fija la velocidad en cada fotograma, así que hacer zoom ya no muestra ni deja activo el indicador de 2x.
- Los badges y etiquetas de anuncio («Ad», «Anuncio»...) se ocultan en cuanto se detecta el anuncio, así que los anuncios saltados ya no muestran su marca durante un segundo.
- Girar el móvil con un vídeo abierto ya no deja el WebView en negro hasta que se toca la pantalla: tras el cambio de configuración se fuerza un fotograma nuevo.
- El pellizco para llenar la pantalla ya no muestra fotogramas negros: el vídeo se escala con una transformación CSS en vez de cambiar el tamaño de su caja, así no se reconstruye la superficie de vídeo del WebView.

## [0.1.0] - 2026-12-03

### Añadido

- Ventana de portada con **Abrir YouTube** y **Salir**, y atajos Enter/Esc.
- Ventana de YouTube con perfil persistente de WebView2 y user agent de Chrome de escritorio.
- Bloqueo de anuncios en varias capas: limpieza de la respuesta del reproductor, filtrado de peticiones `youtubei`, ocultación por CSS, aceleración/avance del anuncio, clic en saltar/cerrar y eliminación de diálogos de bloqueo.
- Restauración automática de volumen, velocidad y reproducción tras un anuncio, con reanudación automática del vídeo principal.
- Reproducción en segundo plano al minimizar la ventana.
- Pantalla completa, modo cine y ventanas de Google dentro de la app.
- Enlace de apoyo a PayPal validado contra una lista blanca de hosts.
- Instalador NSIS para Windows x64 (por usuario, sin administrador).
- Documentación bilingüe (inglés/español), política de seguridad, guía de contribución y plantillas de issues/PR.

### Cambiado

- Content Security Policy estricta activada en la ventana de la portada.
- Depuración remota (CDP) limitada a compilaciones debug.
- Protección SmartScreen de WebView2 mantenida activa.
- `pin-project-lite` actualizado de 0.2.18 (retirado) a 0.2.19.

### Seguridad

- Los comandos de la app se declaran en el manifiesto de Tauri y solo se conceden a la ventana local de la portada; la ventana remota de YouTube no puede invocarlos.
- Auditoría completa de secretos, PII y metadatos antes de publicar.
- `.gitignore` ampliado para secretos, claves, builds, logs, bases de datos y capturas privadas.
- Eliminado un script de captura del escritorio que podía incluir ventanas ajenas.
- Documentado el único aviso aceptado (`RUSTSEC-2026-0543`, `chrono` sin mantenedor, no se compila en Windows) en `src-tauri/.cargo/audit.toml`.
- `cargo audit` y `npm audit` limpios en el momento de la release.

[Sin publicar]: https://github.com/Arben-TEC/de-tube/compare/v0.1.1...HEAD
[0.1.1]: https://github.com/Arben-TEC/de-tube/releases/tag/v0.1.1
[0.1.0]: https://github.com/Arben-TEC/de-tube/releases/tag/v0.1.0
