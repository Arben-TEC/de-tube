# Solución de problemas

Busca tu síntoma y aplica la solución. Si nada funciona, [abre una issue](#informar-de-un-problema) con los datos que se indican al final.

## Referencia rápida

| Síntoma | Causa probable | Sección |
| --- | --- | --- |
| La app se cierra al instante | Falta WebView2 o fallo al arrancar | [La app no arranca](#la-app-no-arranca) |
| La ventana de YouTube está en blanco o negra | Red, WebView2 o GPU | [Ventana en blanco](#ventana-de-youtube-en-blanco-o-negra) |
| Google dice que el navegador puede no ser seguro | Google rechazó el WebView integrado | [Inicio de sesión](#google-dice-que-el-navegador-puede-no-ser-seguro) |
| El inicio de sesión se abre fuera de la app | Un enlace se escapó del WebView | [Ventana de inicio de sesión](#el-inicio-de-sesión-se-abre-en-el-navegador-del-sistema) |
| Los vídeos se quedan cargando | Red, DRM o restricción regional | [Reproducción](#los-vídeos-no-se-reproducen) |
| No hay sonido | Salida de Windows, reproductor silenciado o estado del anuncio | [Sin audio](#no-hay-audio) |
| Vuelven los anuncios | YouTube cambió el reproductor | [Vuelven los anuncios](#vuelven-los-anuncios) |
| El audio se corta al minimizar | Ahorro de energía u otra ventana | [Segundo plano](#el-audio-se-corta-al-minimizar) |
| Aviso de SmartScreen | Ejecutable sin firmar | [SmartScreen](#windows-protege-mi-pc) |

## La app no arranca

1. Comprueba que está instalado **WebView2 Evergreen**: abre *Configuración → Aplicaciones → Aplicaciones instaladas* y busca **Microsoft Edge WebView2 Runtime**.
2. Si falta, instálalo desde Microsoft y vuelve a abrir De-Tube.
3. Prueba el `detube.exe` portable de la release, si está disponible, para descartar un instalador dañado.
4. Revisa el Visor de eventos de Windows → *Registros de Windows → Aplicación* por si hay un error de `detube.exe`.

## Ventana de YouTube en blanco o negra

1. Espera 10–15 segundos: la primera carga tras un restablecimiento puede ser lenta.
2. Comprueba la conexión y abre <https://www.youtube.com> en tu navegador normal.
3. Desactiva temporalmente VPN, proxy o filtros DNS y reintenta.
4. Actualiza el runtime de WebView2 y Windows.
5. Si solo está negro el área del vídeo pero la página carga, actualiza el controlador de la GPU; WebView2 usa aceleración por hardware.
6. Reinicia De-Tube. Si persiste, restablece el perfil (consulta [Restablecer la sesión](#restablecer-la-sesión)).

## Google dice que el navegador puede no ser seguro

A veces Google rechaza navegadores integrados con *Este navegador o aplicación puede no ser seguro*.

1. Actualiza primero Windows y el runtime de WebView2.
2. Cierra De-Tube por completo y vuelve a abrirlo.
3. Prueba otra red (por ejemplo, los datos de tu móvil) para descartar un proxy o una VPN.
4. Comprueba que la fecha y la hora del sistema son correctas.
5. No desactives funciones de seguridad de Google ni compartas tu contraseña con nadie.

Este control lo decide Google. Si persiste, usa YouTube en un navegador normal hasta que haya una actualización compatible de WebView2 o de la app, y abre una issue con tus versiones de Windows y WebView2.

## El inicio de sesión se abre en el navegador del sistema

De-Tube mantiene la navegación dentro del WebView. Si una ventana de Google se escapó a tu navegador:

1. Termina el inicio de sesión allí y vuelve a De-Tube.
2. Cierra De-Tube y vuelve a abrirlo; la sesión debería estar ya dentro de la app.
3. Si vuelve a ocurrir, anota qué botón pulsaste y repórtalo.

## Los vídeos no se reproducen

1. Comprueba que el mismo vídeo se reproduce en tu navegador normal.
2. Algunos vídeos tienen bloqueo regional, restricción de edad o requieren membresía de canal; esas restricciones siguen aplicándose en De-Tube.
3. Desactiva VPN/proxy y reintenta.
4. Limpia el perfil de WebView (consulta [Restablecer la sesión](#restablecer-la-sesión)) y vuelve a iniciar sesión.
5. Actualiza De-Tube a la última release: YouTube cambia su reproductor a menudo.

## No hay audio

1. Revisa el mezclador de volumen de Windows: De-Tube no debe estar silenciado.
2. Haz clic una vez en el reproductor y pulsa <kbd>M</kbd> para alternar el silencio.
3. Si el silencio empezó justo después de un anuncio, pausa y vuelve a reproducir; el volumen debería restaurarse automáticamente.
4. Cambia el dispositivo de salida predeterminado en Windows y reintenta.

## Vuelven los anuncios

El bloqueo es del lado del cliente y depende del reproductor y los endpoints actuales de YouTube.

1. Actualiza De-Tube a la última release.
2. Cierra y vuelve a abrir la app para recargar el script inyectado.
3. Si los anuncios siguen, abre una issue con:
   - versión de De-Tube,
   - versiones de Windows y WebView2,
   - tipo de anuncio (previo, intermedio, del feed, banner),
   - tu región,
   - si ocurre en todos los vídeos.

No incluyas cookies, el correo de tu cuenta ni capturas con datos personales.

## El audio se corta al minimizar

1. Asegúrate de que minimizas la ventana de **YouTube**, no la portada.
2. Revisa *Configuración → Sistema → Energía y batería*: el ahorro de energía agresivo puede suspender apps en segundo plano.
3. Desactiva temporalmente el *Ahorro de energía* y reintenta.
4. Algunos auriculares Bluetooth se desconectan al estar inactivos; prueba con altavoces.

## Uso elevado de CPU o memoria

YouTube es una aplicación web pesada. Si el consumo es anómalo:

1. Cierra ventanas o pestañas extra dentro de la app (solo se ejecuta la ventana de YouTube).
2. Actualiza WebView2 y el controlador de la GPU.
3. Desactiva la aceleración por hardware en la configuración gráfica de Windows solo como prueba; normalmente aumenta el uso de CPU.
4. Reinicia la app para vaciar la caché.

## Windows protege mi PC

El instalador aún no está firmado. Verifica la suma SHA-256 de la release y usa **Más información → Ejecutar de todas formas**. Nunca omitas SmartScreen con un archivo que no hayas descargado de este repositorio.

## El teclado no funciona

- En la portada: <kbd>Enter</kbd> abre YouTube y <kbd>Esc</kbd> sale.
- Dentro de YouTube: haz clic una vez en la página para darle el foco y usa los atajos de YouTube.
- Si <kbd>Esc</kbd> no sale de pantalla completa, pulsa <kbd>F</kbd> o usa el botón del reproductor.

## Restablecer la sesión

1. Cierra De-Tube.
2. Borra:

   ```text
   %LOCALAPPDATA%\com.debloat.detube
   ```

3. Abre De-Tube y vuelve a iniciar sesión.

Esto elimina cookies, caché y la sesión de Google. No toca tu cuenta de Google ni ningún otro archivo.

## Informar de un problema

Abre una issue en <https://github.com/Arben-TEC/de-tube/issues> e incluye:

- Versión de De-Tube (por ejemplo `0.1.0`).
- Versión de Windows (`winver`).
- Versión de WebView2 (*Configuración → Aplicaciones → Aplicaciones instaladas → Microsoft Edge WebView2 Runtime*).
- Si usas el instalador o una compilación propia.
- Pasos para reproducir, resultado esperado y resultado real.
- Texto de registro relevante, sin correos, tokens ni datos personales.

Para vulnerabilidades de seguridad, **no abras una issue pública**; sigue [SECURITY.es.md](../../SECURITY.es.md).
