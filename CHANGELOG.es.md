# Changelog

Todos los cambios importantes del proyecto se documentan aquí.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/)
y el proyecto usa [Versionado Semántico](https://semver.org/lang/es/).

## [Sin publicar]

### Añadido

- Presentación bilingüe del proyecto (`PRESENTACION.md` / `PRESENTATION.md`) con capturas reales de la portada, la historia del proyecto, el enfoque «IA para bien» y el modelo de apps gratis a cambio de un café.
- APK de Android fuera de Play Store añadido a la hoja de ruta.
- Hook pre-commit que bloquea archivos prohibidos y patrones de secretos de alta confianza, además de un flujo de seguridad en GitHub Actions con gitleaks, `npm audit` y `cargo audit`.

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

[Sin publicar]: https://github.com/Arben-TEC/de-tube/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/Arben-TEC/de-tube/releases/tag/v0.1.0
