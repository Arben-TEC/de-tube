# Desarrollo

Esta página explica cómo se construye De-Tube, dónde vive cada pieza y las reglas que lo mantienen seguro.

## Preparación

Sigue [Instalación](instalacion.md#compilar-desde-el-código) para instalar Node.js, Rust (MSVC) y Visual Studio Build Tools, y después:

```powershell
git clone https://github.com/Arben-TEC/de-tube.git
cd de-tube
npm install
npm run dev
```

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Compilación de desarrollo de Tauri con recarga del host Rust |
| `npm run build` | Compilación release e instalador NSIS |
| `npm run tauri -- <args>` | CLI de Tauri sin procesar |

## Estructura

```text
.
├── src/
│   ├── index.html          marcado de la portada
│   ├── styles.css          estilos de la portada (sin framework)
│   ├── main.js             lógica de la portada: abrir/salir, enlace de PayPal
│   └── adblock.js          script inyectado en YouTube antes del JS de la página
├── src-tauri/
│   ├── src/lib.rs          ventanas, comandos y flags de WebView2
│   ├── src/main.rs         punto de entrada del binario
│   ├── tauri.conf.json     metadatos, CSP y configuración del bundle
│   ├── capabilities/       permisos IPC de la ventana de portada
│   ├── icons/              iconos de la app (generados)
│   └── Cargo.toml          dependencias de Rust y perfil release
├── docs/                   documentación bilingüe
├── tools/                  scripts locales de CDP/QA (no se distribuyen)
└── package.json            scripts del frontend y CLI de Tauri
```

## Arquitectura

### Dos ventanas

1. **`main`** — la portada. Carga `src/index.html` mediante `frontendDist` de Tauri y tiene acceso IPC, limitado por `capabilities/default.json` a acciones básicas de ventana.
2. **`youtube`** — un `WebviewWindowBuilder` apuntado a `https://www.youtube.com/`. Usa:
   - un directorio de datos propio de WebView2 (`%LOCALAPPDATA%\com.debloat.detube\youtube`);
   - un user agent de Chrome para que Google lo trate como navegador de escritorio;
   - `initialization_script(ADBLOCK_SCRIPT)`, que se ejecuta antes del JavaScript de YouTube en cada navegación;
   - navegación restringida a los esquemas `http`, `https`, `about`, `data` y `blob`;
   - `on_new_window(Allow)` para que las ventanas de Google se queden en el WebView;
   - flags de WebView2 que activan la reproducción automática y desactivan la limitación en segundo plano.

Al cerrar la ventana `youtube` se oculta y vuelve la portada; la app sigue ejecutándose hasta cerrar la portada o pulsar **Salir**.

### Comandos

| Comando | Entrada | Comportamiento |
| --- | --- | --- |
| `open_youtube` | — | Enfoca la ventana de YouTube existente o la crea; oculta la portada |
| `open_support` | `url` | Analiza la URL, comprueba el host contra una lista blanca de PayPal y la abre con `rundll32`/`xdg-open` |

Solo se registran esos dos comandos. Se declaran en el manifiesto de la app de Tauri (`build.rs`), así que no son invocables globalmente: `capabilities/default.json` los concede únicamente a la ventana `main`. No hay plugin de sistema de archivos, shell ni HTTP.

### Script antianuncios

`src/adblock.js` se incluye en tiempo de compilación con `include_str!`. Se ejecuta en el contexto de la página de YouTube y:

1. intercepta `window.ytInitialPlayerResponse` para borrar `adPlacements`, `playerAds` y `adSlots`;
2. envuelve `fetch` y `XMLHttpRequest` para limpiar el JSON de `/youtubei/v1/player` y devolver respuestas vacías en los endpoints de anuncios;
3. inyecta un `<style>` que oculta los renderizadores de anuncios y la interfaz publicitaria del reproductor;
4. consulta cada 100 ms: al detectar un anuncio lo silencia, pone `playbackRate = 16`, avanza cerca del final, pulsa los botones de saltar/cerrar y elimina los diálogos que bloquean por usar adblock; después restaura silencio/velocidad y fuerza la reproducción del vídeo principal.

Las estadísticas se guardan en `window.__DETUBE_STATS__` solo para depuración. No se envía nada por la red.

## Depuración

La depuración remota está **limitada en tiempo de compilación**:

```rust
if cfg!(debug_assertions) && std::env::var("DETUBE_CDP").is_ok() {
    args.push_str(" --remote-debugging-port=9222");
}
```

```powershell
$env:DETUBE_CDP = "1"
npm run dev
node tools/cdp-inspect.mjs
```

Las compilaciones release ignoran la variable, así que el puerto nunca se expone. Los scripts de `tools/` son ayudas de desarrollo y no se empaquetan.

Comprobaciones útiles dentro de la página:

```js
window.__DETUBE_STATS__
document.querySelectorAll("video").length
document.getElementById("movie_player")?.className
```

## Invariantes de seguridad

No se debe fusionar un cambio que rompa alguno de estos puntos:

- **Sin enlaces externos arbitrarios.** `open_support` debe seguir validando el host contra una lista blanca.
- **Sin CDP en release.** Mantén la comprobación `cfg!(debug_assertions)`.
- **La CSP sigue siendo estricta.** `app.security.csp` no puede ser `null`; evita añadir orígenes remotos de scripts o estilos.
- **Sin secretos ni datos personales.** Nada de tokens, correos, rutas privadas, nombres reales ni capturas del escritorio en código, docs, pruebas o assets.
- **Sin plugins nuevos sin revisión.** Los plugins de archivos, shell, procesos o HTTP amplían la superficie de ataque y necesitan una justificación documentada.
- **La ventana de YouTube sigue siendo remota.** Mantén los comandos declarados en `AppManifest::commands` (`build.rs`) y concédelos solo mediante `capabilities` limitado a `main`. No añadas nunca una capacidad `remote`.
- **SmartScreen sigue activo.** No desactives `msSmartScreenProtection` ni protecciones similares de WebView2.
- **Dependencias auditadas.** Ejecuta `cargo audit` y `npm audit` antes de una release; documenta cualquier aviso aceptado en `src-tauri/.cargo/audit.toml`.

## Lista de QA manual

Antes de cada release:

- [ ] `npm run build` termina sin avisos que afecten al runtime.
- [ ] La portada abre y se ven los dos botones.
- [ ] <kbd>Enter</kbd> abre YouTube; <kbd>Esc</kbd> sale.
- [ ] El inicio de sesión de Google se completa dentro de la app (usa una cuenta de prueba, nunca una compartida).
- [ ] Un vídeo normal se reproduce con audio.
- [ ] Un vídeo con anuncio previo empieza después de saltarlo.
- [ ] Al minimizar, el audio sigue sonando.
- [ ] Al cerrar la ventana de YouTube vuelve la portada.
- [ ] **Invítame a un café** abre el navegador del sistema; otros hosts se rechazan.
- [ ] Una compilación release **no** escucha en el puerto 9222 aunque exista `DETUBE_CDP=1`.
- [ ] `cargo audit` y `npm audit` están limpios.
- [ ] No se añadieron datos personales, secretos ni capturas del escritorio.

## Estilo

- Rust: `cargo fmt`, `cargo clippy` cuando esté disponible; mantén `panic = "abort"` y LTO en release.
- JavaScript: ES2022 vanilla, sin bundler, sin framework y sin dependencias nuevas salvo necesidad estricta.
- Los textos de la interfaz están en español; los identificadores en inglés. Los comentarios pueden estar en español, como el código actual.
- Los cambios de documentación deben hacerse en `docs/en/` y `docs/es/`, y en ambos README.
- Los commits siguen [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `chore:`).

## Pruebas

Todavía no hay una suite automatizada. El script antianuncios se verifica manualmente contra YouTube en vivo, que cambia con frecuencia. Son bienvenidas las contribuciones que añadan pruebas deterministas (fixtures del DOM, pruebas del parser); consulta [CONTRIBUTING.es.md](../../CONTRIBUTING.es.md).
