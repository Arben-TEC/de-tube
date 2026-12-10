#[cfg(desktop)]
use tauri::webview::NewWindowResponse;
use tauri::{Manager, WebviewUrl, WebviewWindowBuilder};

const ADBLOCK_SCRIPT: &str = include_str!("../../src/adblock.js");
#[cfg(desktop)]
const DESKTOP_SCRIPT: &str = include_str!("../../src/desktop.js");
#[cfg(mobile)]
const MOBILE_SCRIPT: &str = include_str!("../../src/mobile.js");
#[cfg(mobile)]
const YOUTUBE_URL: &str = "https://m.youtube.com/";

#[cfg(windows)]
fn open_external(url: &str) {
    let _ = std::process::Command::new("rundll32")
        .args(["url.dll,FileProtocolHandler", url])
        .spawn();
}

#[cfg(all(not(windows), not(mobile)))]
fn open_external(url: &str) {
    let _ = std::process::Command::new("xdg-open").arg(url).spawn();
}

/// En Android los enlaces externos se abren en el navegador del sistema
/// mediante el plugin oficial `opener`.
#[cfg(mobile)]
fn open_external(app: &tauri::AppHandle, url: &str) -> Result<(), String> {
    use tauri_plugin_opener::OpenerExt;
    app.opener()
        .open_url(url, None::<String>)
        .map_err(|e| e.to_string())
}

/// Dominios de apoyo aceptados (botón del café y comando `open_support`).
const SUPPORT_HOSTS: &[&str] = &["paypal.me", "www.paypal.me", "paypal.com", "www.paypal.com"];

fn is_support_url(url: &tauri::Url) -> bool {
    let host = url.host_str().unwrap_or_default();
    SUPPORT_HOSTS.iter().any(|allowed| host == *allowed)
}

/// En móvil Tauri solo admite un WebView, así que se crea aquí con el script
/// antianuncios como script de arranque (se ejecuta antes que el JS de YouTube
/// en cada navegación). En Android abre YouTube directamente (sin portada).
#[cfg(mobile)]
fn build_main_window(app: &tauri::AppHandle) -> tauri::Result<()> {
    let url: tauri::Url = YOUTUBE_URL.parse().expect("URL de YouTube válida");
    WebviewWindowBuilder::new(app, "main", WebviewUrl::External(url))
        .initialization_script(ADBLOCK_SCRIPT)
        .initialization_script(MOBILE_SCRIPT)
        // UA de Chrome móvil sin el token "wv" que delata al WebView.
        .user_agent(
            "Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 \
             (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36",
        )
        .build()?;
    Ok(())
}

/// Abre un enlace externo en el navegador del sistema. Solo se permite PayPal,
/// para evitar que la portada pueda abrir URLs arbitrarias.
#[tauri::command]
fn open_support(app: tauri::AppHandle, url: String) -> Result<(), String> {
    let parsed: tauri::Url = url.parse().map_err(|e| format!("URL inválida: {e}"))?;
    if !is_support_url(&parsed) {
        return Err("Enlace no permitido".into());
    }
    #[cfg(mobile)]
    {
        open_external(&app, parsed.as_str())
    }
    #[cfg(desktop)]
    {
        let _ = &app;
        open_external(parsed.as_str());
        Ok(())
    }
}

#[tauri::command]
async fn open_youtube(app: tauri::AppHandle) -> Result<(), String> {
    #[cfg(desktop)]
    {
        open_youtube_desktop(app)
    }
    // En Android no hay segunda ventana: se navega el WebView principal.
    #[cfg(mobile)]
    {
        let main = app
            .get_webview_window("main")
            .ok_or_else(|| "Ventana principal no disponible".to_string())?;
        let url: tauri::Url = YOUTUBE_URL
            .parse()
            .map_err(|e| format!("URL inválida: {e}"))?;
        main.navigate(url).map_err(|e| e.to_string())
    }
}

#[cfg(desktop)]
fn open_youtube_desktop(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(existing) = app.get_webview_window("youtube") {
        let _ = existing.show();
        let _ = existing.set_focus();
        return Ok(());
    }
    build_youtube_window(app)
}

#[cfg(desktop)]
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
        .initialization_script(DESKTOP_SCRIPT)
        // UA de Chrome para que Google no detecte el WebView integrado.
        .user_agent(
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 \
             (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36",
        )
        .on_navigation(|url| {
            // El botón del café (o cualquier enlace a PayPal) se abre en el
            // navegador del sistema, nunca dentro del WebView.
            if is_support_url(url) {
                open_external(url.as_str());
                return false;
            }
            // Toda la navegación web se mantiene DENTRO del WebView. El filtro
            // anterior enviaba al navegador del sistema dominios no listados
            // (p. ej. accounts.google.es) y el login se quedaba cargando aquí.
            matches!(url.scheme(), "http" | "https" | "about" | "data" | "blob")
        })
        // Las ventanas que abre YouTube/Google con window.open (login, sign in)
        // deben ser ventanas del WebView, nunca del navegador del sistema.
        .on_new_window(|url, _features| {
            if is_support_url(&url) {
                open_external(url.as_str());
                NewWindowResponse::Deny
            } else {
                NewWindowResponse::Allow
            }
        });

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
    let builder = tauri::Builder::default();

    // El plugin solo se usa en Android para abrir PayPal fuera de la app.
    #[cfg(mobile)]
    let builder = builder.plugin(tauri_plugin_opener::init());

    builder
        .setup(|app| {
            // Escritorio: sin portada, se abre YouTube directamente.
            #[cfg(desktop)]
            build_youtube_window(app.handle().clone())
                .map_err(|e| Box::<dyn std::error::Error>::from(std::io::Error::other(e)))?;
            // En móvil Tauri solo admite un WebView y se crea aquí.
            #[cfg(mobile)]
            build_main_window(app.handle())?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![open_youtube, open_support])
        .on_window_event(|window, event| {
            // Al cerrar la ventana de YouTube se cierra la aplicación (ya no
            // hay portada a la que volver).
            #[cfg(desktop)]
            if window.label() == "youtube"
                && matches!(event, tauri::WindowEvent::CloseRequested { .. })
            {
                window.app_handle().exit(0);
            }
            #[cfg(mobile)]
            let _ = (window, event);
        })
        .run(tauri::generate_context!())
        .expect("error al iniciar De-Tube");
}
