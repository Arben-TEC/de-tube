# Contribuir a De-Tube

Gracias por tu interés. De-Tube es un proyecto pequeño, así que las contribuciones claras y centradas son las más útiles.

## Antes de empezar

1. Busca en las [issues](https://github.com/Arben-TEC/de-tube/issues) y pull requests existentes.
2. Para un error, abre una issue con la [plantilla de error](.github/ISSUE_TEMPLATE/bug_report.yml).
3. Para una función nueva, abre primero una issue para acordar el alcance.
4. Para problemas de seguridad, sigue [SECURITY.es.md](SECURITY.es.md) en lugar de abrir una issue pública.

## Preparar el entorno

Consulta [Instalación](docs/es/instalacion.md#compilar-desde-el-código) y [Desarrollo](docs/es/desarrollo.md).

```powershell
git clone https://github.com/Arben-TEC/de-tube.git
cd de-tube
npm install
npm run dev
```

## Ramas y commits

Activa la protección local una vez por clon:

```powershell
npm run hooks:install
```

El hook pre-commit bloquea archivos `.env` preparados, claves privadas y patrones de secretos de alta confianza. La integración continua aplica la misma idea en [`.github/workflows/security.yml`](.github/workflows/security.yml) con gitleaks, `npm audit` y `cargo audit`.

- Crea ramas desde `main`: `feat/icono-bandeja`, `fix/reanudar-tras-anuncio`, `docs/guia-instalacion`.
- Usa [Conventional Commits](https://www.conventionalcommits.org/):

```text
feat: añadir icono en la bandeja
fix: restaurar el volumen tras un anuncio intermedio
docs: traducir la guía de solución de problemas
chore: actualizar tauri a 2.14
```

- Mantén commits pequeños y centrados. Un cambio lógico por commit.
- No reescribas historial publicado ni hagas force push en ramas compartidas.

## Pull requests

Una buena pull request:

- explica **qué** cambia y **por qué**, en inglés o español;
- enlaza la issue relacionada;
- mantiene el diff centrado y evita cambios de formato ajenos;
- incluye notas de prueba manual (y pruebas automatizadas cuando sea posible);
- actualiza **ambas** versiones de idioma de los docs y el README cuando cambia el comportamiento;
- actualiza `CHANGELOG.md` y `CHANGELOG.es.md` para cambios visibles;
- no contiene **secretos, datos personales ni capturas del escritorio**.

Usa la [plantilla de pull request](.github/pull_request_template.md).

## Guías de código

- **Rust:** ejecuta `cargo fmt` y, cuando esté disponible, `cargo clippy`. Mantén el perfil release (`lto`, `panic = "abort"`, `strip`).
- **JavaScript:** ES2022 vanilla, sin bundler ni framework. Evita dependencias nuevas salvo necesidad estricta; explica el motivo en la PR.
- **Idioma de la interfaz:** español. Identificadores del código: inglés. Los comentarios pueden estar en español, como el código actual.
- **Invariantes de seguridad:** lee [Desarrollo → Invariantes de seguridad](docs/es/desarrollo.md#invariantes-de-seguridad) antes de tocar ventanas, comandos, CSP o capacidades.
- **Documentación:** los cambios deben existir en `docs/en/` y `docs/es/`, además de `README.md` y `README.es.md`.

## Pruebas manuales

El script antianuncios depende de YouTube en vivo. Antes de abrir una PR que lo toque, prueba al menos:

- [ ] un vídeo con anuncio previo;
- [ ] un vídeo largo con anuncio intermedio;
- [ ] reproducción normal, pausa/reanudación y volumen;
- [ ] un feed con anuncios;
- [ ] reproducción minimizada;
- [ ] que una compilación **release** no exponga el puerto 9222.

Añade el resultado a la descripción de la PR.

## Datos en los informes

Al compartir registros o capturas, elimina:

- tu correo, nombre y avatar de Google;
- cookies, tokens o datos de sesión;
- rutas locales con tu nombre de usuario de Windows;
- otras ventanas y notificaciones abiertas.

Si hace falta una captura, captura solo la ventana de De-Tube, nunca todo el escritorio.

## Licencia

Al contribuir aceptas que tu aportación se licencia bajo la [Licencia MIT](LICENSE), la misma del proyecto.

---

[English version](CONTRIBUTING.md)
