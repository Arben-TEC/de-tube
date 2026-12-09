# Installation

De-Tube targets **Windows 10/11 x64** for the desktop app. There is also an **Android APK** (arm64): see [Android APK](android.md) for its build, signing and install steps.

## Requirements

| Component | Minimum | Notes |
| --- | --- | --- |
| Windows | 10 (2004+) or 11, x64 | ARM64 is not tested |
| WebView2 | Evergreen runtime | Preinstalled on Windows 11; the installer downloads it if missing |
| RAM | 4 GB | YouTube itself uses most of it |
| Disk | ~10 MB for the app | Plus the WebView2 profile and cache |
| Network | Internet access | YouTube and Google sign-in are online services |

For building from source you also need:

- **Node.js 20+** (tested with 22.11)
- **Rust stable** with the `x86_64-pc-windows-msvc` toolchain (tested with 1.100)
- **Visual Studio 2022 Build Tools** with *Desktop development with C++* (MSVC v143 and the Windows SDK)

## Installer (recommended)

1. Open the [Releases](https://github.com/Arben-TEC/de-tube/releases) page.
2. Download `De-Tube_0.1.0_x64-setup.exe` and, optionally, its SHA-256 checksum from the release notes.
3. Run the installer. It installs **per user**, so no administrator rights are required.
4. Launch **De-Tube** from the Start menu.

### Verify the download (optional)

```powershell
Get-FileHash .\De-Tube_0.1.0_x64-setup.exe -Algorithm SHA256
```

Compare the result with the checksum published in the release. If they differ, delete the file and download it again from this repository only.

### SmartScreen

The executable is **not code-signed yet**. Windows may show *Windows protected your PC*:

1. Click **More info**.
2. Check that the publisher is unknown and that you downloaded the file from this repository.
3. Click **Run anyway**.

Never bypass SmartScreen for a file from an unknown source.

## Build from source

### 1. Install the toolchain

1. Install [Visual Studio 2022 Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) and select **Desktop development with C++**.
2. Install [Rust](https://rustup.rs/) and keep the default **stable MSVC** toolchain.
3. Install [Node.js](https://nodejs.org/) 20 or newer.
4. Make sure the **WebView2 Evergreen runtime** is present (it ships with Windows 11 and with current Edge installations).

Verify:

```powershell
node --version
npm --version
rustc --version
cargo --version
```

### 2. Clone and install dependencies

```powershell
git clone https://github.com/Arben-TEC/de-tube.git
cd de-tube
npm install
```

### 3. Run in development

```powershell
npm run dev
```

Tauri compiles the Rust host, serves `src/` and opens the cover window. Changes to the frontend are picked up on restart; Rust changes trigger a recompile.

### 4. Build the release

```powershell
npm run build
```

Output:

| File | Purpose |
| --- | --- |
| `src-tauri/target/release/detube.exe` | Portable executable |
| `src-tauri/target/release/bundle/nsis/De-Tube_0.1.0_x64-setup.exe` | NSIS installer |

The first build takes several minutes because all Rust dependencies are compiled. Later builds are incremental.

> If `cargo` is not found, close and reopen the terminal after installing Rust, or add `%USERPROFILE%\.cargo\bin` to `PATH`.

## Update

Run the installer of the new version over the existing installation. The Google session is stored outside the installation directory, in `%LOCALAPPDATA%\com.debloat.detube\youtube`, so it is preserved.

## Uninstall

1. Open **Settings → Apps → Installed apps**.
2. Find **De-Tube** and choose **Uninstall**.
3. Optional: delete `%LOCALAPPDATA%\com.debloat.detube` to remove the saved Google session, cache and cookies.

## Installation troubleshooting

| Symptom | Fix |
| --- | --- |
| *WebView2 runtime not found* | Install the [Evergreen runtime](https://developer.microsoft.com/microsoft-edge/webview2/) and run the installer again |
| SmartScreen blocks the installer | Follow the steps above; verify the checksum first |
| `npm run build` fails with a linker error | Install the C++ workload and the Windows SDK in Visual Studio Build Tools |
| `cargo` or `rustc` not found | Reopen the terminal or add `%USERPROFILE%\.cargo\bin` to `PATH` |
| Build fails on a path with spaces or accents | Clone into a short ASCII path such as `C:\dev\de-tube` |

Still stuck? See [Troubleshooting](troubleshooting.md) or open an issue.
