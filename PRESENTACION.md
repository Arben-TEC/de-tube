# De-Tube · Presentación del proyecto

<p align="center">
  <img src="src-tauri/icons/128x128.png" width="96" alt="Icono de De-Tube" />
</p>

<p align="center">
  <strong>YouTube, sin anuncios. Tu cuenta, tu historial, tu reproductor.</strong><br />
  <a href="PRESENTATION.md">Read this in English</a> ·
  <a href="README.es.md">README</a> ·
  <a href="docs/README.md">Documentación</a>
</p>

![Portada real de De-Tube](docs/assets/cover-window.png)

---

## De qué va esto

De-Tube es una aplicación de escritorio para Windows que abre **la interfaz real de YouTube** en una ventana propia, con **tu propia cuenta de Google**. No es un clon, no es una lista de vídeos robada y no hay que volver a empezar de cero: entras con tu cuenta de siempre y conservas tus suscripciones, tu historial, tus listas, tus vídeos favoritos y tus recomendaciones.

Lo que cambia es lo de siempre: **los anuncios desaparecen**. Y desaparecen bien, sin romper el reproductor, sin pelearse con la sesión y sin mandarte a un servidor raro.

Detrás hay una idea sencilla: una persona que quiere ver un vídeo no debería tener que pelearse con seis interrupciones, ni pagar una suscripción para ver lo que ya estaba viendo. De-Tube intenta devolver eso: **ver lo que viniste a ver**.

---

## Por qué lo hice

No voy a fingir que esto nace de una estrategia de mercado. Nace de una molestia real y de una idea que se repite demasiado en el software de hoy: **cada vez más cosas se alquilan, cada vez menos cosas se poseen**.

Hoy hasta las herramientas básicas viven detrás de una suscripción. Programas que antes comprabas una vez y usabas diez años ahora se pagan cada mes. Funciones que deberían ser obvias quedan en el plan «Pro». Las licencias se han vuelto caras, los planes se multiplican y el usuario termina pagando por capas de cosas que antes venían incluidas.

De-Tube es mi pequeña respuesta a eso: **software útil, directo y gratis**, hecho con herramientas modernas y pensado para que lo use gente normal, no solo quien puede permitirse otra suscripción.

Hay una frase que resume bastante bien la intención: **construir para el pueblo**. No para el escaparate, no para el inversor, no para el ranking de productos. Para la persona que abre el portátil después de comer y quiere ver un documental sin que la interrumpan.

---

## La IA, para algo bueno

Últimamente se habla mucho de la IA desde el miedo: que si sustituye, que si automatiza, que si nos deja sin trabajo. Y hay motivos para preguntarse cosas. Pero también hay otra cara, y esta es la que me interesa: **la IA como herramienta que ayuda a construir cosas que antes no estaban al alcance de una sola persona**.

De-Tube es un ejemplo pequeño pero real. Un desarrollador solo, con tiempo limitado, puede hoy:

- auditar dependencias y buscar vulnerabilidades;
- revisar la seguridad de una app antes de publicarla;
- escribir documentación bilingüe decente;
- detectar fugas de datos personales en el código;
- ordenar el proyecto, los commits y las releases.

Eso antes eran horas, o directamente un equipo. Hoy es una herramienta más, como lo fue el compilador o el depurador. **La IA no decide qué construir ni por qué; eso sigue siendo humano.** Lo que hace es bajar el coste de hacerlo bien.

Esa es la parte que quiero destacar aquí: **IA para bien** significa usarla para crear, para revisar, para documentar, para que más gente pueda publicar software libre, seguro y cuidado. No para llenar internet de ruido, sino para que una idea pequeña llegue a alguien y funcione.

---

## Qué hace exactamente

- **La interfaz real de YouTube** — inicias sesión con Google y conservas suscripciones, historial, listas, «me gusta» y recomendaciones.
- **Bloqueo en varias capas** — limpia la respuesta del reproductor, filtra los endpoints de publicidad de `youtubei`, oculta los bloques de anuncios del feed y del reproductor, y salta o acelera los cortes.
- **Reanudación automática** — silencia solo durante el anuncio, lo acelera, lo lleva al final y después restaura volumen, velocidad y estado para seguir con el vídeo principal.
- **Reproducción en segundo plano** — el audio sigue sonando al minimizar la ventana.
- **Pantalla completa, modo cine y ventanas de Google** — todo se queda dentro de la app, incluidas las ventanas de inicio de sesión y el 2FA.
- **Sesión persistente** — tu sesión de Google sobrevive a los reinicios en un perfil local de WebView2.
- **Sin telemetría** — sin analítica, sin cuentas propias y sin servidor. El tráfico va a YouTube/Google y, solo si haces clic, a PayPal.
- **Configuración endurecida** — CSP estricta, enlaces externos con lista blanca y depuración remota desactivada en las compilaciones release.

<details>
<summary><strong>Ver capturas de la portada</strong></summary>

<br />

| Portada completa | Detalle editorial |
| --- | --- |
| ![Portada de De-Tube](docs/assets/cover-window.png) | ![Detalle de la portada](docs/assets/cover-detail.png) |

| Tarjeta de vista previa |
| --- |
| ![Vista previa](docs/assets/cover-preview.png) |

</details>

---

## Cómo está construido

Tauri 2 y Rust alojan una ventana **WebView2** apuntada a `https://www.youtube.com/`. Antes de que se ejecute el JavaScript de YouTube, un script de inicialización:

1. elimina `adPlacements`, `playerAds` y `adSlots` de `ytInitialPlayerResponse`;
2. envuelve `fetch` y `XMLHttpRequest` para limpiar las respuestas de `/youtubei/v1/player` y cortocircuitar los endpoints de anuncios;
3. inyecta CSS que oculta los renderizadores de anuncios y la interfaz publicitaria del reproductor;
4. cada 100 ms detecta la reproducción de un anuncio, lo silencia, lo acelera a 16×, avanza hasta el final, pulsa los botones de saltar/cerrar y después restaura el estado anterior.

La portada es HTML, CSS y JavaScript sin bundler. El lado Rust expone **solo dos comandos**, `open_youtube` y `open_support` (limitado a PayPal), y se los concede únicamente a la ventana local de la portada. La ventana remota de YouTube **no puede invocarlos**.

```text
src/                 portada (HTML/CSS/JS) y script antianuncios inyectado
src-tauri/           host Rust, configuración de Tauri, iconos y capacidades
docs/                documentación bilingüe (English / Español)
tools/               scripts locales de CDP y QA (solo desarrollo)
```

**Requisitos:** Windows 10 u 11 x64, WebView2 Evergreen y unos 10 MB de disco. Para compilar: Node.js 20+, Rust estable y Visual Studio 2022 Build Tools con C++.

```powershell
git clone https://github.com/Arben-TEC/de-tube.git
cd de-tube
npm install
npm run build
```

---

## Lo que viene

- [ ] **APK para Android, fuera de Play Store** — la siguiente meta grande: llevar De-Tube al móvil con un APK que se pueda instalar directamente, sin depender de la tienda ni de sus reglas.
- [ ] Interfaz en inglés y selector de idioma dentro de la app.
- [ ] Icono en la bandeja del sistema y mini-reproductor.
- [ ] Compilaciones firmadas y actualizaciones automáticas.
- [ ] Pruebas automatizadas del script antianuncios.

El APK es la pieza que más me interesa: **software que la gente pueda descargar y usar sin pedir permiso a una plataforma**. Si se puede hacer en Windows, también debería poder hacerse en un teléfono.

---

## Apps gratis a cambio de un café

Este es el trato, y es literal:

**Yo hago aplicaciones gratis. Tú, si te sirven y te apetece, me invitas a un café.**

Sin suscripción, sin plan Pro, sin funciones bloqueadas, sin letra pequeña. Si De-Tube te ahorra anuncios y te resulta útil, y quieres devolver algo, con un café basta. Si no puedes o no quieres, también está bien: la app sigue siendo tuya y sigue siendo gratis.

<p align="center">
  <a href="https://paypal.me/ArbenUrcelay"><strong>☕ Invítame a un café en PayPal</strong></a>
</p>

Ese enlace solo se abre si tú haces clic. La app no envía nada por su cuenta.

---

## Independencia y responsabilidad

De-Tube es un proyecto personal independiente. **No está afiliado, respaldado ni patrocinado por Google ni por YouTube**. El bloqueo de anuncios en el cliente puede entrar en conflicto con las condiciones de servicio de YouTube en tu país. Úsalo bajo tu responsabilidad, solo con contenido que tengas derecho a ver y respetando la legislación local.

El binario todavía no está firmado, así que SmartScreen puede mostrar *Windows protegió tu PC*. Elige **Más información → Ejecutar de todas formas** solo si lo descargaste de este repositorio.

---

## Créditos y licencia

Creado y mantenido por **[Arben-TEC](https://github.com/Arben-TEC)**.

[MIT](LICENSE) © 2026 Arben-TEC.

YouTube y Google son marcas de Google LLC. Este proyecto no está afiliado a ellos.

<p align="center">
  <sub>Hecho con cuidado, algo de café y bastante menos paciencia de la que parece.</sub>
</p>
