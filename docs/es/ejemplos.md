# Ejemplos

Flujos habituales y qué esperar de De-Tube 0.1.0.

## 1. Ver un vídeo largo sin cortes publicitarios

1. Abre **De-Tube** → **Abrir YouTube**.
2. Busca un vídeo largo o ábrelo desde tus suscripciones.
3. Reprodúcelo y deja la ventana abierta.

**Esperado:** los anuncios previos y los cortes se silencian, se aceleran y se saltan. El vídeo principal se reanuda en el punto en el que se interrumpió, con el volumen y la velocidad que tenías.

## 2. Escuchar música mientras trabajas

1. Inicia una lista de reproducción o una mezcla larga.
2. Minimiza la ventana de YouTube.

**Esperado:** el audio sigue sonando. La limitación de temporizadores en segundo plano de Chromium está desactivada para esta ventana, así que la reproducción no se pausa ni se ralentiza.

3. Restaura la ventana para cambiar de pista o pausar.

## 3. Ver un tutorial en pantalla completa

1. Inicia un vídeo.
2. Pulsa <kbd>F</kbd> o el botón de pantalla completa del reproductor.
3. Pulsa <kbd>Esc</kbd> para salir.

**Esperado:** la pantalla completa ocupa todo el monitor y sigue funcionando después de saltar anuncios. Al salir vuelves al reproductor normal, no a la portada.

## 4. Cambiar entre cuentas de Google

1. Pulsa tu avatar en YouTube.
2. Elige **Cambiar de cuenta** o **Añadir cuenta**.
3. Completa el flujo de Google en la ventana que se abre.

**Esperado:** cada cuenta conserva su historial y sus suscripciones. Todas comparten el mismo perfil local de WebView2, así que siguen con la sesión iniciada entre reinicios.

## 5. Cerrar sesión y restablecer el perfil

1. Cierra De-Tube (**Salir**).
2. Borra esta carpeta:

   ```text
   %LOCALAPPDATA%\com.debloat.detube\youtube
   ```

3. Vuelve a abrir De-Tube y entra en YouTube.

**Esperado:** YouTube vuelve a pedirte que inicies sesión. No se elimina nada más de tu equipo.

> Borrar la carpeta también elimina la caché. La primera carga tras el restablecimiento puede tardar un poco más.

## 6. Actualizar sin perder la sesión

1. Ejecuta el instalador de la nueva versión sobre la anterior.
2. Abre De-Tube.

**Esperado:** sigues con la sesión iniciada, porque la sesión vive en `%LOCALAPPDATA%`, no en la carpeta de instalación.

## 7. Inspeccionar el bloqueador (desarrollo)

El puerto de depuración remota está disponible **solo en compilaciones debug**:

```powershell
$env:DETUBE_CDP = "1"
npm run dev
```

Después, en otra terminal, usa los scripts de `tools/` (esperan el puerto `9222`):

```powershell
node tools/cdp-inspect.mjs
node tools/cdp-adtest.mjs
```

Dentro de la página de YouTube puedes leer los contadores:

```js
window.__DETUBE_STATS__
// { adTicks, seekAttempts, seekOk, skipClicks, rateSet, firstAdAt, lastAdAt, resumes }
```

**Esperado:** `adTicks` aumenta mientras se gestiona un anuncio y `resumes` aumenta cuando se reanuda el vídeo principal. Las compilaciones release ignoran `DETUBE_CDP` y nunca abren el puerto.

## 8. Apoyar el proyecto

1. En la portada, pulsa **Invítame a un café**.

**Esperado:** el enlace se abre en tu navegador predeterminado. De-Tube solo permite hosts de PayPal; cualquier otra URL la rechaza el comando de Rust.

## 9. Desinstalar y limpiar

1. **Configuración → Aplicaciones → Aplicaciones instaladas → De-Tube → Desinstalar**.
2. Opcional: borra `%LOCALAPPDATA%\com.debloat.detube`.

**Esperado:** se eliminan la app y su entrada del instalador. El segundo paso, opcional, borra la sesión de Google y la caché.
