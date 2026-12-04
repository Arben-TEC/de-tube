# Política de seguridad

## Versiones con soporte

| Versión | Soporte |
| --- | --- |
| 0.1.x | Sí |
| Versiones anteriores o sin etiqueta | No |

Solo la última release recibe correcciones de seguridad.

## Informar de una vulnerabilidad

**No abras una issue pública para una vulnerabilidad.**

Usa el informe privado de vulnerabilidades de GitHub:

1. Abre <https://github.com/Arben-TEC/de-tube/security/advisories/new>.
2. Describe el problema con detalle suficiente para reproducirlo.

Si el informe privado no está disponible, abre una issue pública mínima pidiendo un canal privado y **no incluyas ningún detalle de la vulnerabilidad**.

Incluye:

- versión afectada (`0.1.0`, commit o release);
- versiones de Windows y WebView2;
- impacto y escenario de ataque;
- pasos para reproducir o una prueba de concepto mínima;
- cualquier corrección sugerida;
- si quieres aparecer en los créditos.

No incluyas credenciales reales, cookies, correos de cuentas ni datos de otras personas.

## Qué esperar

- **Acuse de recibo:** con la mejor diligencia posible en 7 días.
- **Triaje:** confirmación, evaluación de gravedad y plazo propuesto.
- **Corrección:** una release de parche o una mitigación documentada. Los plazos dependen de la complejidad.
- **Divulgación:** coordinada. Da un tiempo razonable para corregir antes de publicar detalles.
- **Crédito:** en las notas de la release si lo deseas.

Es un proyecto personal mantenido con la mejor diligencia posible. No hay programa de recompensas.

## Alcance

Dentro del alcance:

- el host de Rust (`src-tauri/`) y sus comandos;
- la portada (`src/`) y el script antianuncios (`src/adblock.js`);
- la configuración de Tauri, CSP, capacidades y ajustes del instalador;
- vulnerabilidades de dependencias que afecten a De-Tube de forma realista.

Fuera del alcance:

- YouTube, las cuentas de Google y los servicios de Google;
- restricciones o suspensiones de cuentas por usar la app;
- el contenido o la legalidad de los anuncios;
- vulnerabilidades de dependencias de terceros que no afecten a De-Tube (repórtalas al proyecto original);
- la falta de firma de código o los avisos de SmartScreen (limitación conocida);
- ingeniería social, acceso físico o ataques que requieran un equipo ya comprometido.

## Salvo conducto

La investigación de buena fe es bienvenida si:

- solo pruebas con cuentas y datos propios;
- no accedes, modificas ni exfiltras datos de otras personas;
- no degradas el servicio para los demás (sin DoS, spam ni automatización masiva);
- no usas ingeniería social contra el mantenedor;
- informas en privado y das tiempo para corregir.

## Diseño de seguridad

- Content Security Policy estricta en la ventana de la portada.
- Los enlaces externos se limitan a una lista blanca de PayPal en el comando de Rust.
- Los dos comandos de la app se declaran en el manifiesto de Tauri (`build.rs`) y solo se conceden a la portada local. La ventana remota de YouTube no tiene capacidades y no puede invocarlos.
- El Chrome DevTools Protocol solo se compila en compilaciones debug y nunca se expone en release.
- Sin telemetría, analítica, backend ni servidores de terceros.
- La sesión de Google se queda en el perfil local de WebView2.

Consulta [Desarrollo](docs/es/desarrollo.md#invariantes-de-seguridad) para las reglas que deben respetar las contribuciones.

---

[English version](SECURITY.md)
