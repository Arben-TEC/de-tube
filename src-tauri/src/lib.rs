use tauri::webview::NewWindowResponse;
use tauri::{Manager, WebviewUrl, WebviewWindowBuilder};

const ADBLOCK_SCRIPT: &str = include_str!("../../src/adblock.js");

#[cfg(windows)]
fn open_external(url: &str) {
    let _ = std::process::Command::new("rundll32")
        .args(["url.dll,FileProtocolHandler", url])
        .spawn();
}

#[cfg(not(windows))]
fn open_external(url: &str) {
    let _ = std::process::Command::new("xdg-open").arg(url).spawn();
}

fn show_cover(app: &tauri::AppHandle) {
    if let Some(main) = app.get_webview_window("main") {
        let _ = main.show();
        let _ = main.set_focus();
    }
}

/// Abre un enlace externo en el navegador del sistema. Solo se permite PayPal,
/// para evitar que la portada pueda abrir URLs arbitrarias.
#[tauri::command]
fn open_support(url: String) -> Result<(), String> {
    let parsed: tauri::Url = url.parse().map_err(|e| format!("URL inválida: {e}"))?;
    let host = parsed.host_str().unwrap_or_default();
    const ALLOWED: &[&str] = &["paypal.me", "www.paypal.me", "paypal.com", "www.paypal.com"];
    if !ALLOWED.iter().any(|allowed| host == *allowed) {
        return Err("Enlace no permitido".into());
    }
    open_external(parsed.as_str());
    Ok(())
}

#[tauri::command]
async fn open_youtube(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(existing) = app.get_webview_window("youtube") {
        let _ = existing.show();
        let _ = existing.set_focus();
        return Ok(());
    }

    if let Some(main) = app.get_webview_window("main") {
        let _ = main.hide();
    }

    let error_app = app.clone();
    let result = build_youtube_window(app);
    if result.is_err() {
        show_cover(&error_app);
    }
    result
}

fn build_youtube_window(app: tauri::AppHandle) -> Result<(), String> {
    let url: tauri::Url = "https://www.youtube.com/"
        .parse()
        .map_err(|e| format!("URL inválida: {e}"))?;

    // WebView2 exige directorios distintos cuando cambian los argumentos.
    let data_dir = app
        .path()
        .app_local_data_dir()
        .map_err(|e| e.to_string())?
        .join("youtube");

    let mut builder = WebviewWindowBuilder::new(&app, "youtube", WebviewUrl::External(url))
        .title("De-Tube · YouTube")
        .data_directory(data_dir)
        .inner_size(1280.0, 800.0)
        .min_inner_size(760.0, 520.0)
        .center()
        .focused(true)
        .maximized(true)
        .initialization_script(ADBLOCK_SCRIPT)
        // UA de Chrome para que Google no detecte el WebView integrado.
        .user_agent(
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 \
             (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36",
        )
        .on_navigation(|url| {
            // Toda la navegación web se mantiene DENTRO del WebView. El filtro
            // anterior enviaba al navegador del sistema dominios no listados
            // (p. ej. accounts.google.es) y el login se quedaba cargando aquí.
            matches!(url.scheme(), "http" | "https" | "about" | "data" | "blob")
        })
        // Las ventanas que abre YouTube/Google con window.open (login, sign in)
        // deben ser ventanas del WebView, nunca del navegador del sistema.
        .on_new_window(|_url, _features| NewWindowResponse::Allow);

    // Reproducción en segundo plano y sin throttling al minimizar.
    #[cfg(windows)]
    {
        let mut args = String::from(
            "--autoplay-policy=no-user-gesture-required \
             --disable-background-timer-throttling \
             --disable-renderer-backgrounding \
             --disable-backgrounding-occluded-windows \
             --disable-features=msWebOOUI,msPdfOOUI",
        );
        // El puerto de depuración remota solo se habilita en compilaciones de
        // desarrollo. En una release nunca se expone, aunque la variable exista.
        if cfg!(debug_assertions) && std::env::var("DETUBE_CDP").is_ok() {
            args.push_str(" --remote-debugging-port=9222");
        }
        builder = builder.additional_browser_args(&args);
    }

    let window = builder.build().map_err(|e| e.to_string())?;
    let _ = window.show();
    let _ = window.set_focus();
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![open_youtube, open_support])
        .on_window_event(|window, event| {
            // Volver a la portada únicamente cuando el usuario cierra la
            // ventana de YouTube. Los cambios de tamaño/pantalla completa no
            // tocan la portada.
            if window.label() == "youtube"
                && matches!(event, tauri::WindowEvent::CloseRequested { .. })
            {
                show_cover(&window.app_handle().clone());
            }
        })
        .run(tauri::generate_context!())
        .expect("error al iniciar De-Tube");
}
