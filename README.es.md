<p align="center">
  <img src="src-tauri/icons/128x128.png" width="96" alt="Icono de De-Tube" />
</p>

<h1 align="center">De-Tube</h1>

<p align="center">
  <strong>YouTube, sin anuncios. Tu cuenta, tu historial, tu reproductor.</strong><br />
  <a href="README.md">English</a> ·
  <a href="PRESENTACION.md">Presentación</a> ·
  <a href="docs/README.md">Documentación</a> ·
  <a href="SECURITY.es.md">Seguridad</a> ·
  <a href="CONTRIBUTING.es.md">Contribuir</a>
</p>

<p align="center">
  <img alt="Licencia: MIT" src="https://img.shields.io/badge/licencia-MIT-yellow.svg" />
  <img alt="Plataforma: Windows" src="https://img.shields.io/badge/plataforma-Windows-0078D6.svg" />
  <img alt="Plataforma: Android" src="https://img.shields.io/badge/plataforma-Android-3DDC84.svg" />
  <img alt="Tauri 2" src="https://img.shields.io/badge/Tauri-2-24C8DB.svg" />
  <img alt="Rust" src="https://img.shields.io/badge/Rust-stable-000000.svg" />
</p>

![Portada de De-Tube](docs/assets/cover.png)

**De-Tube** abre la interfaz real de YouTube con tu propia cuenta de Google: una aplicación de escritorio para Windows sobre WebView2 y un APK de Android que ejecuta `m.youtube.com` en un WebView. Bloquea los anuncios en el cliente, salta los cortes automáticamente y mantiene la reproducción al minimizar la ventana.

> [!IMPORTANT]
> De-Tube es un proyecto personal independiente. **No está afiliado, respaldado ni patrocinado por Google ni por YouTube**. El bloqueo de anuncios en el cliente puede entrar en conflicto con las condiciones de servicio de YouTube en tu país. Úsalo bajo tu responsabilidad, solo con contenido que tengas derecho a ver y respetando la legislación local.

## Características

- **La interfaz real de YouTube** — inicia sesión con Google y conserva tus suscripciones, historial, listas, vídeos que te gustan y recomendaciones.
- **Bloqueo en varias capas** — elimina los anuncios de la respuesta del reproductor, filtra los endpoints `youtubei` de publicidad, oculta los elementos publicitarios del feed y del reproductor y salta o acelera los cortes.
- **Reanudación automática** — solo silencia durante el anuncio; después restaura el volumen, la velocidad y el estado de reproducción y reanuda el vídeo principal.
- **Reproducción en segundo plano** — se desactiva la limitación de temporizadores para que el audio siga sonando al minimizar.
- **Pantalla completa y ventanas de Google** — la pantalla completa, el modo cine y las ventanas de inicio de sesión se quedan dentro de la app.
- **APK de Android** — abre YouTube directamente, con pantalla completa nativa que gira a horizontal y un pellizco que escala solo el vídeo, sin botones superpuestos.
- **Sesión persistente** — la sesión de Google sobrevive a los reinicios en un perfil local de WebView2.
- **Sin telemetría** — sin analítica, sin cuentas y sin servidor propio. El tráfico va a YouTube/Google y, solo si haces clic, a PayPal.
- **Configuración endurecida** — CSP estricta, enlaces externos limitados a una lista blanca y depuración remota desactivada en las compilaciones release.

## Requisitos

| | |
| --- | --- |
| Sistema | Windows 10 u 11, x64 · Android 7.0+ (arm64) |
| WebView2 | Runtime Evergreen (incluido en Windows 11; el instalador puede descargarlo) |
| Disco | ~10 MB (Windows) · ~6 MB (APK de Android) |
| Solo para compilar | Node.js 20+, Rust estable, Visual Studio 2022 Build Tools con la carga de trabajo de C++ |

## Instalación

### Instalador de Windows (recomendado)

1. Descarga `De-Tube_0.1.0_x64-setup.exe` desde **Releases** (la última release agrupa las dos descargas).
2. Ejecútalo. Se instala por usuario y no requiere permisos de administrador.
3. El binario aún no está firmado, así que SmartScreen puede mostrar *Windows protegió tu PC*. Elige **Más información → Ejecutar de todas formas** solo si lo descargaste de este repositorio.

### APK de Android

1. Descarga `detube-0.1.1-arm64-release.apk` desde **Releases** (la última release agrupa las dos descargas).
2. Ábrelo en el móvil y permite instalar desde esta fuente cuando Android lo pida.
3. El APK es para móviles arm64 y abre YouTube directamente. Va firmado con la clave de depuración, así que Play Protect puede avisar: instálalo solo si lo descargaste de este repositorio.

Compilación, firma y pruebas en emulador: **[APK de Android](docs/es/android.md)**.

### Compilar desde el código

```powershell
git clone https://github.com/Arben-TEC/de-tube.git
cd de-tube
npm install
npm run dev      # desarrollo
npm run build    # compilación release + instalador NSIS
```

Artefactos:

- `src-tauri/target/release/detube.exe`
- `src-tauri/target/release/bundle/nsis/De-Tube_0.1.0_x64-setup.exe`

Requisitos completos e instrucciones paso a paso: **[Instalación](docs/es/instalacion.md)**.

## Uso

1. Abre De-Tube.
2. Pulsa **Abrir YouTube** (o <kbd>Enter</kbd>).
3. Inicia sesión con tu cuenta de Google. Completa el 2FA dentro de la ventana de la app.
4. Disfruta como siempre. Los anuncios se bloquean y se saltan; al cerrar la ventana de YouTube vuelves a la portada.

En Android el APK se salta la portada y abre YouTube directamente; usa el gesto atrás del sistema para salir de pantalla completa.

| Atajo | Acción |
| --- | --- |
| <kbd>Enter</kbd> | Abrir YouTube |
| <kbd>Esc</kbd> | Salir |

Tu sesión se guarda en `%LOCALAPPDATA%\com.debloat.detube\youtube`. Borra esa carpeta para cerrar sesión y restablecer el perfil de WebView.

Más: **[Primeros pasos](docs/es/primeros-pasos.md)** · **[Ejemplos](docs/es/ejemplos.md)** · **[Solución de problemas](docs/es/solucion-de-problemas.md)**.

## Cómo funciona

Tauri 2 y Rust alojan una ventana WebView2 apuntada a `https://www.youtube.com/`. Un script de inicialización se ejecuta antes que el JavaScript de YouTube y:

1. elimina `adPlacements`, `playerAds` y `adSlots` de `ytInitialPlayerResponse`;
2. envuelve `fetch` y `XMLHttpRequest` para limpiar las respuestas de `/youtubei/v1/player` y cortocircuitar los endpoints de anuncios;
3. inyecta CSS que oculta los renderizadores de anuncios y la interfaz publicitaria del reproductor;
4. cada 100 ms detecta la reproducción de un anuncio, lo silencia, lo acelera a 16×, avanza hasta el final, pulsa los botones de saltar/cerrar y después restaura el estado anterior y reanuda el vídeo.

La portada es HTML/CSS/JS sin bundler. El lado Rust expone solo dos comandos, `open_youtube` y `open_support` (limitado a PayPal), y los concede únicamente a la ventana local de la portada. La arquitectura completa está en **[Desarrollo](docs/es/desarrollo.md)**.

## Configuración

De-Tube no tiene archivo de configuración y no necesita claves de API, tokens ni `.env` en producción. Las variables exclusivas de desarrollo están documentadas en [`.env.example`](.env.example); `DETUBE_CDP=1` habilita el Chrome DevTools Protocol en el puerto `9222` **solo en compilaciones debug**.

## Estructura del proyecto

```text
src/                 portada (HTML/CSS/JS) y script antianuncios inyectado
src-tauri/           host Rust, configuración de Tauri, iconos y capacidades
docs/                documentación bilingüe (English / Español)
tools/               scripts locales de CDP y QA (solo desarrollo)
```

## Hoja de ruta

- [ ] Interfaz en inglés y selector de idioma
- [ ] Icono en la bandeja del sistema y mini-reproductor
- [ ] Compilaciones firmadas y actualizaciones automáticas
- [ ] Pruebas automatizadas del script antianuncios
- [ ] APK de Android distribuido fuera de Play Store

## Contribuir

Las issues y pull requests son bienvenidas. Lee primero **[CONTRIBUTING.es.md](CONTRIBUTING.es.md)**. Para vulnerabilidades, usa **[SECURITY.es.md](SECURITY.es.md)**; no abras una issue pública.

## Créditos

Creado y mantenido por **[Arben-TEC](https://github.com/Arben-TEC)**.

## Licencia

[MIT](LICENSE) © 2026 Arben-TEC.

YouTube y Google son marcas de Google LLC. Este proyecto no está afiliado a ellos.
