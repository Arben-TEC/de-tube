# Primeros pasos

Esta guía te lleva desde una instalación nueva hasta ver YouTube sin anuncios.

## 1. Abrir la aplicación

Inicia **De-Tube** desde el menú Inicio. Verás la portada con dos botones:

- **Abrir YouTube** — abre la ventana de YouTube (o la enfoca si ya está abierta).
- **Salir** — cierra la aplicación.

Teclado: <kbd>Enter</kbd> abre YouTube y <kbd>Esc</kbd> sale.

## 2. Iniciar sesión con Google

1. En la ventana de YouTube, pulsa **Iniciar sesión**.
2. Completa el flujo de Google, incluido el 2FA o la llave de acceso si tu cuenta los usa.
3. La ventana de inicio de sesión se queda dentro de De-Tube; no se envía a tu navegador del sistema.

De-Tube nunca ve, guarda ni transmite tu contraseña de Google. Las credenciales las gestiona Google dentro de la ventana WebView2 y solo las cookies de sesión resultantes se guardan localmente en WebView2.

> Si Google muestra *Este navegador o aplicación puede no ser seguro*, consulta [Solución de problemas](solucion-de-problemas.md#google-dice-que-el-navegador-puede-no-ser-seguro).

## 3. Ver vídeos

Usa YouTube igual que en un navegador:

- Tus suscripciones, historial, listas, “me gusta” y recomendaciones son los de tu cuenta de Google.
- La calidad, los subtítulos, la velocidad, el modo cine y la pantalla completa funcionan con normalidad.
- Los atajos de YouTube funcionan dentro del reproductor (<kbd>Espacio</kbd>, <kbd>K</kbd>, <kbd>J</kbd>, <kbd>L</kbd>, <kbd>F</kbd>, <kbd>M</kbd>).

### Cómo se nota el bloqueo de anuncios

- Los anuncios del feed, los banners y la barra lateral no se muestran.
- Los anuncios previos y los cortes se silencian, se aceleran y se saltan automáticamente; puede aparecer un breve fotograma negro en lugar del anuncio.
- Después del anuncio, De-Tube restaura el volumen y la velocidad anteriores y reanuda el vídeo principal.
- Como la reproducción automática está activada, el vídeo puede empezar sin un clic adicional después de saltar el anuncio.

Si un anuncio empieza a reproducirse con normalidad, probablemente YouTube haya cambiado el reproductor: consulta [Solución de problemas](solucion-de-problemas.md#vuelven-los-anuncios).

## 4. Reproducción en segundo plano

Minimiza la ventana de YouTube y el audio seguirá sonando. Es intencionado: De-Tube desactiva la limitación de temporizadores en segundo plano de Chromium para la ventana de YouTube.

Para detener la reproducción, usa los controles del reproductor o cierra la ventana de YouTube.

## 5. Pantalla completa y cierre

- **Pantalla completa**: usa el botón del reproductor o <kbd>F</kbd>. <kbd>Esc</kbd> sale de pantalla completa.
- **Cerrar la ventana de YouTube**: De-Tube la oculta y vuelve a mostrar la portada. La sesión sigue iniciada.
- **Salir**: usa **Salir** en la portada o cierra la ventana de la portada. El proceso termina.

## 6. Cuentas

Puedes añadir o cambiar cuentas de Google desde el menú del avatar de YouTube, como siempre. Todas las sesiones comparten el mismo perfil de WebView2:

```text
%LOCALAPPDATA%\com.debloat.detube\youtube
```

Para cerrar sesión de todo, borra esa carpeta con De-Tube cerrado. El siguiente arranque empezará con un perfil limpio.

## 7. Privacidad y red

| Pregunta | Respuesta |
| --- | --- |
| ¿De-Tube recopila telemetría? | No. No hay analítica, sistema de cuentas ni servidor propio. |
| ¿A dónde va el tráfico? | A YouTube y Google dentro del WebView, y a PayPal solo si pulsas *Invítame a un café*. |
| ¿Mi sesión se sube a algún sitio? | No. Las cookies y la caché se quedan en el perfil local de WebView2. |
| ¿La app lee mis archivos? | No. Abre una URL fija de YouTube y una portada local. |
| ¿La portada puede abrir enlaces arbitrarios? | No. `open_support` solo acepta `paypal.com` / `paypal.me`. |

## Lista de comprobación del primer arranque

- [ ] De-Tube abre y muestra la portada.
- [ ] **Abrir YouTube** abre la ventana de YouTube.
- [ ] El inicio de sesión de Google se completa dentro de la app.
- [ ] Un vídeo se reproduce con sonido.
- [ ] Al minimizar, el audio sigue sonando.
- [ ] Al cerrar la ventana de YouTube vuelve la portada.
- [ ] **Salir** cierra la aplicación.

Siguiente: [Ejemplos](ejemplos.md) para flujos habituales o [Solución de problemas](solucion-de-problemas.md) si algo falla.
