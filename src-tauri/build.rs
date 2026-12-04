fn main() {
    // Al declarar los comandos de la app en el manifiesto, dejan de estar
    // permitidos por defecto en todas las ventanas. Solo la portada local los
    // recibe, a través de `capabilities/default.json`.
    tauri_build::try_build(
        tauri_build::Attributes::new().app_manifest(
            tauri_build::AppManifest::new().commands(&["open_youtube", "open_support"]),
        ),
    )
    .expect("error al ejecutar tauri-build");
}
