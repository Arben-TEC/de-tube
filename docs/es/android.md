# APK de Android

De-Tube se puede compilar como APK para Android e instalar fuera de Google Play.

## Requisitos

- Android SDK con `platform-tools`, una versión de build-tools y el NDK `27.3.13750724`.
- JDK 17.
- Rust con los objetivos de Android:
  - `rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android`
- `ANDROID_HOME`, `ANDROID_NDK_HOME` y `JAVA_HOME` apuntando a esas carpetas.

## Preparación la primera vez

```bash
npm run tauri android init
npm run android:setup
```

`android:setup` vuelve a aplicar el código Android propio que vive fuera de
`gen/`:

- `MainActivity.kt` — insets de borde a borde, iconos del launcher, host de
  pantalla completa y navegación atrás solo con el gesto del sistema, sin botón
  flotante. También fuerza un fotograma nuevo del WebView al girar, porque antes
  la página se quedaba en negro hasta que el usuario tocaba la pantalla. En
  Android la app abre directamente en `https://m.youtube.com/` (`lib.rs` usa la
  web móvil como URL de la ventana principal), así que no hay portada que
  atravesar.
- `AndroidWebFullscreenController.kt` — pantalla completa real: horizontal,
  barras del sistema ocultas y reproductor encajado con `MATCH_PARENT`. No añade
  ningún botón superpuesto: se sale con el gesto atrás del sistema o con los
  controles del propio reproductor, y al salir vuelve a vertical.
- `src/mobile.js` — pellizco para llenar la pantalla completa. Al separar dos
  dedos se escala solo el elemento `video` con una transformación CSS hasta
  cubrir la pantalla (recortando lo necesario); al juntarlos vuelve al encuadre
  original. Escalar con una transformación en vez de cambiar el tamaño de la caja
  del vídeo mantiene intacta la superficie del WebView, así que el pellizco ya no
  muestra fotogramas negros. La barra de progreso y los controles no se escalan,
  los gestos de un dedo siguen llegando a YouTube y el zoom elegido se conserva
  mientras el vídeo está a pantalla completa. Durante el pellizco, los arrastres
  táctiles y de puntero no llegan a YouTube, así que un gesto impreciso no dispara
  su deslizamiento de salir de pantalla completa, y el 2x temporal de
  «mantener pulsado» se cancela dentro de YouTube: se limpia su temporizador
  interno de 500 ms, se oculta su aviso de 2x durante el gesto y se fija la
  velocidad en cada fotograma, así que el zoom no muestra ni deja activo el 2x.
  Un desplazamiento de un píxel fuerza un fotograma nuevo tras girar, para que la
  página no se quede en negro.
- `RustWebChromeClient.kt` — sustitución local del cliente generado para que
  `onShowCustomView` no se rechace.
- `app/build.gradle.kts` — firma del release y exclusión del
  `RustWebChromeClient.kt` generado.

El icono del launcher se copia desde `src-tauri/icons/android` y usa el mismo
arte de De-Tube que el `.exe` de Windows.

`src-tauri/gen/` está ignorado por git, así que ejecuta `npm run android:setup`
cada vez que se regenere `gen/`.

## Compilar

Debug (rápido, grande, útil para logcat):

```bash
npm run tauri android build -- --debug --target aarch64 --apk
```

Release (optimizado, el que se distribuye):

```bash
npm run tauri android build -- --target aarch64 --apk
```

El APK de release va firmado con la clave de depuración para poder instalarlo a
mano. Para una publicación pública, sustituye
`signingConfig = signingConfigs.getByName("debug")` en `app/build.gradle.kts`
por un keystore propio (nunca lo subas al repositorio).

Salida:

```
src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release.apk
```

## Instalar

```bash
adb install -r app-universal-release.apk
adb shell am start -n com.debloat.detube/.MainActivity
```

## Probar sin móvil

El APK se puede probar en un emulador de Android. Hay un requisito
imprescindible: la **virtualización por hardware** (AMD-V / SVM, o Intel VT-x)
debe estar activada en la BIOS/UEFI. Sin ella, el emulador oficial de Android
se niega a arrancar imágenes x86.

> **Importa la ABI.** Un emulador ejecuta código x86_64, así que compila el APK
> con `--target x86_64` para probarlo ahí. El APK `--target aarch64` es el de los
> móviles reales.

### Opciones

| Opción | ¿Necesita virtualización? | Notas |
| --- | --- | --- |
| **Emulador oficial de Android (AVD)** | Sí (SVM/VT-x) | La opción ligera y fiable. Crea un AVD pequeño: 2 GB de RAM y 2 núcleos. Es el mismo motor de Android Studio. |
| **Veyra** (GitHub: `Artleboss2/Veyra`) | No, cae a software (`-accel tcg`) | QEMU + Android-x86 9.0. Runtime de ~1,1 GB, sin permisos de administrador, licencia MIT. Proyecto muy nuevo: revisa el código antes de ejecutarlo. |
| **AndroidBox** (GitHub: `Wolklaw/AndroidBox`) | Sí | Envoltorio limpio del emulador oficial. No elimina el requisito de virtualización. |
| **redroid / Waydroid / WSA** | Sí | Prácticos en Linux o vía WSL2/Hyper-V. No sirven mientras SVM esté desactivado. |

### Ruta recomendada

1. Activa **SVM Mode** (Gigabyte: *Advanced CPU Settings → SVM Mode*) en la
   BIOS/UEFI. Es gratis, requiere un reinicio y desbloquea todos los emuladores.
2. Instala el emulador y una imagen x86_64:

   ```bash
   sdkmanager "emulator" "system-images;android-36;google_apis;x86_64"
   avdmanager create avd -n detube -k "system-images;android-36;google_apis;x86_64" --device pixel_6
   emulator -avd detube -memory 2048 -cores 2
   ```

3. `adb install -r app-universal-release.apk` y abre De-Tube.

### Sin tocar la BIOS

Veyra es la única opción encontrada que cae explícitamente a **emulación por
software** (`-accel tcg`) cuando Windows Hypervisor Platform no está disponible.
Ejecuta Android-x86 9.0 (API 28) en QEMU con 1,5–3 GB de RAM para el invitado.
Como es x86_64 y todavía no tiene traducción ARM, compila un APK x86_64 para él:

```bash
npm run tauri android build -- --target x86_64 --apk
```

Espera un arranque lento y tirones, y comprueba que el WebView de Android 9 sea
lo bastante moderno para la web móvil de YouTube; actualiza Android System
WebView si la página se ve mal.

## Limitaciones conocidas

- La pantalla completa está implementada de forma nativa: el reproductor gira a
  horizontal, oculta las barras del sistema y llena la pantalla. El gesto atrás
  del sistema (o los controles del propio reproductor) sale de ella; al salir
  vuelve a vertical.
- La app abre directamente en `https://m.youtube.com/`; en Windows se usa el
  diseño de escritorio con la portada.
- Iniciar sesión con Google dentro de un WebView puede estar bloqueado por
  Google. Usa la app normal de YouTube si necesitas la cuenta, o prueba sin sesión.
