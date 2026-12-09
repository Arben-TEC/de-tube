# Instalación

De-Tube está pensado para **Windows 10/11 x64** en escritorio. También hay un **APK de Android** (arm64): consulta [APK de Android](android.md) para compilarlo, firmarlo e instalarlo.

## Requisitos

| Componente | Mínimo | Notas |
| --- | --- | --- |
| Windows | 10 (2004+) u 11, x64 | ARM64 no está probado |
| WebView2 | Runtime Evergreen | Ya viene en Windows 11; el instalador lo descarga si falta |
| RAM | 4 GB | YouTube consume la mayor parte |
| Disco | ~10 MB para la app | Más el perfil y la caché de WebView2 |
| Red | Acceso a Internet | YouTube y el inicio de sesión de Google son servicios en línea |

Para compilar desde el código también necesitas:

- **Node.js 20+** (probado con 22.11)
- **Rust estable** con la toolchain `x86_64-pc-windows-msvc` (probado con 1.100)
- **Visual Studio 2022 Build Tools** con *Desarrollo para el escritorio con C++* (MSVC v143 y el Windows SDK)

## Instalador (recomendado)

1. Abre la página de [Releases](https://github.com/Arben-TEC/de-tube/releases).
2. Descarga `De-Tube_0.1.0_x64-setup.exe` y, opcionalmente, su suma SHA-256 de las notas de la versión.
3. Ejecuta el instalador. Se instala **por usuario**, así que no necesita permisos de administrador.
4. Abre **De-Tube** desde el menú Inicio.

### Verificar la descarga (opcional)

```powershell
Get-FileHash .\De-Tube_0.1.0_x64-setup.exe -Algorithm SHA256
```

Compara el resultado con la suma publicada en la release. Si no coincide, borra el archivo y descárgalo de nuevo solo desde este repositorio.

### SmartScreen

El ejecutable **aún no está firmado**. Windows puede mostrar *Windows protegió tu PC*:

1. Pulsa **Más información**.
2. Comprueba que el editor es desconocido y que descargaste el archivo de este repositorio.
3. Pulsa **Ejecutar de todas formas**.

Nunca omitas SmartScreen con un archivo de origen desconocido.

## Compilar desde el código

### 1. Instalar las herramientas

1. Instala [Visual Studio 2022 Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) y marca **Desarrollo para el escritorio con C++**.
2. Instala [Rust](https://rustup.rs/) y mantén la toolchain **stable MSVC** por defecto.
3. Instala [Node.js](https://nodejs.org/) 20 o superior.
4. Comprueba que está el **runtime WebView2 Evergreen** (viene con Windows 11 y con las instalaciones actuales de Edge).

Verifica:

```powershell
node --version
npm --version
rustc --version
cargo --version
```

### 2. Clonar e instalar dependencias

```powershell
git clone https://github.com/Arben-TEC/de-tube.git
cd de-tube
npm install
```

### 3. Ejecutar en desarrollo

```powershell
npm run dev
```

Tauri compila el host de Rust, sirve `src/` y abre la ventana de la portada. Los cambios del frontend se aplican al reiniciar; los cambios de Rust provocan una recompilación.

### 4. Compilar la release

```powershell
npm run build
```

Salida:

| Archivo | Uso |
| --- | --- |
| `src-tauri/target/release/detube.exe` | Ejecutable portable |
| `src-tauri/target/release/bundle/nsis/De-Tube_0.1.0_x64-setup.exe` | Instalador NSIS |

La primera compilación tarda varios minutos porque compila todas las dependencias de Rust. Las siguientes son incrementales.

> Si `cargo` no se reconoce, cierra y vuelve a abrir la terminal después de instalar Rust, o añade `%USERPROFILE%\.cargo\bin` al `PATH`.

## Actualizar

Ejecuta el instalador de la nueva versión sobre la instalación existente. La sesión de Google se guarda fuera del directorio de instalación, en `%LOCALAPPDATA%\com.debloat.detube\youtube`, así que se conserva.

## Desinstalar

1. Abre **Configuración → Aplicaciones → Aplicaciones instaladas**.
2. Busca **De-Tube** y elige **Desinstalar**.
3. Opcional: borra `%LOCALAPPDATA%\com.debloat.detube` para eliminar la sesión de Google, la caché y las cookies guardadas.

## Problemas de instalación

| Síntoma | Solución |
| --- | --- |
| *No se encuentra el runtime WebView2* | Instala el [runtime Evergreen](https://developer.microsoft.com/microsoft-edge/webview2/) y vuelve a ejecutar el instalador |
| SmartScreen bloquea el instalador | Sigue los pasos de arriba; verifica antes la suma SHA-256 |
| `npm run build` falla con un error del enlazador | Instala la carga de trabajo de C++ y el Windows SDK en Visual Studio Build Tools |
| No se reconoce `cargo` ni `rustc` | Reabre la terminal o añade `%USERPROFILE%\.cargo\bin` al `PATH` |
| La compilación falla en una ruta con espacios o acentos | Clona en una ruta ASCII corta, por ejemplo `C:\dev\de-tube` |

¿Sigue sin funcionar? Consulta [Solución de problemas](solucion-de-problemas.md) o abre una issue.
