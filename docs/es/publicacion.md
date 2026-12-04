# Publicación

De-Tube usa [Versionado Semántico](https://semver.org/lang/es/) y [Keep a Changelog](https://keepachangelog.com/es-ES/).

- `MAJOR` — cambios incompatibles para el usuario (por ejemplo, un formato de perfil nuevo que cierra la sesión a todos).
- `MINOR` — funciones nuevas compatibles.
- `PATCH` — solo correcciones.

## 1. Subir la versión

La versión aparece en tres archivos y debe coincidir en todos:

| Archivo | Campo |
| --- | --- |
| `package.json` | `"version"` |
| `src-tauri/Cargo.toml` | `version` de `[package]` |
| `src-tauri/tauri.conf.json` | `"version"` |

Después actualiza los lockfiles:

```powershell
npm install --package-lock-only
cd src-tauri
cargo check
cd ..
```

`Cargo.lock` debe mostrar la versión nueva del paquete `detube` y ningún cambio no relacionado.

Busca la versión anterior y actualiza las referencias visibles:

```powershell
Select-String -Path README.md,README.es.md,docs -Pattern "0\.1\.0" -Recurse
```

Los nombres de instalador del README y de las guías de instalación incluyen la versión.

## 2. Actualizar los changelogs

Añade una sección en **ambos** archivos, `CHANGELOG.md` y `CHANGELOG.es.md`:

```markdown
## [0.2.0] - 2026-01-15

### Añadido
- ...

### Corregido
- ...
```

Entradas breves, orientadas al usuario y sin datos personales ni URLs internas.

## 3. Ejecutar las comprobaciones de seguridad

```powershell
# Dependencias de Rust (en src-tauri)
cargo audit

# Dependencias de Node
npm audit --package-lock-only

# Escaneo de secretos/PII (cuando gitleaks esté disponible)
gitleaks detect --no-git --source .

# Patrones manuales
Select-String -Path . -Pattern "password\s*=" -Recurse -Include *.rs,*.js,*.json,*.md
```

El único aviso aceptado está documentado en `src-tauri/.cargo/audit.toml`. Cualquier aviso nuevo debe corregirse o aceptarse por escrito antes de publicar.

## 4. Compilar y probar

```powershell
npm run build
```

Artefactos:

- `src-tauri/target/release/detube.exe`
- `src-tauri/target/release/bundle/nsis/De-Tube_<versión>_x64-setup.exe`

Ejecuta la [lista de QA manual](desarrollo.md#lista-de-qa-manual). No publiques una compilación que falle algún punto.

## 5. Generar las sumas

```powershell
Get-FileHash .\src-tauri\target\release\detube.exe -Algorithm SHA256
Get-FileHash .\src-tauri\target\release\bundle\nsis\De-Tube_<versión>_x64-setup.exe -Algorithm SHA256
```

Copia ambas sumas en las notas de la release.

## 6. Commit y etiqueta

```powershell
git add -A
git commit -m "chore(release): v0.2.0"
git tag -a v0.2.0 -m "De-Tube v0.2.0"
git push origin main --follow-tags
```

Nunca hagas force push en `main` ni reescribas una etiqueta publicada.

## 7. Publicar la release en GitHub

Usa la interfaz web o `gh`:

```powershell
gh release create v0.2.0 `
  .\src-tauri\target\release\bundle\nsis\De-Tube_0.2.0_x64-setup.exe `
  .\src-tauri\target\release\detube.exe `
  --title "De-Tube v0.2.0" `
  --notes-file release-notes.md
```

Las notas deben ser bilingües (inglés primero, español debajo) e incluir:

- un resumen breve de los cambios;
- los requisitos de Windows y WebView2;
- el nombre del instalador y las sumas SHA-256;
- un recordatorio de que las compilaciones no están firmadas y SmartScreen puede avisar;
- la nota de actualización (la sesión se conserva).

## 8. Verificar la release

1. Descarga los archivos de la release pública en una carpeta limpia.
2. Recalcula las sumas y compáralas con las notas.
3. Instala la versión nueva sobre la anterior y confirma que la sesión de Google se conserva.
4. Comprueba que la página del repositorio muestra la versión, la licencia y la descripción nuevas.

## Revertir

Si una release sale mal:

1. Publica una versión de parche con la corrección. Es la opción por defecto.
2. Si el artefacto es malicioso o filtra datos, **pide confirmación al propietario antes** de borrar la release o la etiqueta. Borrar releases, etiquetas o ramas publicadas es una acción irreversible que requiere confirmación explícita.

## Ajustes del repositorio que deben seguir activos

- Secret scanning y push protection.
- Alertas y actualizaciones de seguridad de Dependabot.
- Protección de la rama `main` (pull request + comprobaciones cuando exista CI).
- Repositorio privado hasta que el propietario apruebe explícitamente hacerlo público.
