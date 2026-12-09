package com.debloat.detube

import android.content.res.Configuration
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.os.Bundle
import android.util.Log
import android.view.View
import android.view.ViewGroup
import android.webkit.WebChromeClient
import android.webkit.WebView
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : TauriActivity(), AndroidWebFullscreenHost {
  private var webView: WebView? = null
  private val fullscreenController by lazy { AndroidWebFullscreenController(this) }

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)

    // La portada y YouTube usan fondo oscuro: aunque el sistema esté en modo
    // claro, las barras deben llevar iconos claros y las zonas seguras negras.
    window.setBackgroundDrawable(ColorDrawable(Color.BLACK))
    WindowCompat.getInsetsController(window, window.decorView).apply {
      isAppearanceLightStatusBars = false
      isAppearanceLightNavigationBars = false
    }

    // Volver atrás se deja solo al gesto del sistema: primero sale del
    // fullscreen y luego navega por el historial del WebView.
    onBackPressedDispatcher.addCallback(
      this,
      object : OnBackPressedCallback(true) {
        override fun handleOnBackPressed() {
          if (hideFullscreen(true)) return

          val current = webView
          if (current != null && current.canGoBack()) {
            current.goBack()
            return
          }

          isEnabled = false
          try {
            onBackPressedDispatcher.onBackPressed()
          } finally {
            isEnabled = true
          }
        }
      },
    )
  }

  override fun onWebViewCreate(webView: WebView) {
    this.webView = webView
    webView.setBackgroundColor(Color.BLACK)

    // El zoom de página del WebView se desactiva: el pellizco lo gestiona la
    // app para ampliar solo el vídeo, no la interfaz de YouTube.
    webView.settings.apply {
      setSupportZoom(false)
      setBuiltInZoomControls(false)
      setDisplayZoomControls(false)
    }

    // Android 15 (targetSdk 35+) dibuja de borde a borde. El WebView ignora el
    // padding para su viewport interno, así que se usan márgenes: la vista se
    // encoge de verdad y la portada y la cabecera de YouTube dejan de quedar
    // debajo del reloj, la barra de navegación y la cámara.
    ViewCompat.setOnApplyWindowInsetsListener(webView) { view, insets ->
      val bars = insets.getInsets(
        WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout(),
      )
      val params = view.layoutParams
      if (params is ViewGroup.MarginLayoutParams) {
        if (
          params.leftMargin != bars.left ||
          params.topMargin != bars.top ||
          params.rightMargin != bars.right ||
          params.bottomMargin != bars.bottom
        ) {
          params.setMargins(bars.left, bars.top, bars.right, bars.bottom)
          view.layoutParams = params
        }
      }
      Log.i(
        "DeTubeInsets",
        "insets l=${bars.left} t=${bars.top} r=${bars.right} b=${bars.bottom} " +
          "lp=${params?.javaClass?.simpleName}",
      )
      insets
    }
    ViewCompat.requestApplyInsets(webView)
    Log.i("DeTubeInsets", "onWebViewCreate attached=${webView.isAttachedToWindow}")
  }

  /**
   * Girar con un vídeo abierto dejaba el WebView pintado en negro hasta que el
   * usuario tocaba la pantalla. Al cambiar de configuración se invalida la
   * vista y se fuerza un fotograma nuevo desde la propia página.
   */
  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    Log.i("DeTubeRotation", "orientacion=${newConfig.orientation}")
    val current = webView ?: return
    current.post { current.invalidate() }
    current.postDelayed({ refreshWebViewSurface(current) }, 160)
    current.postDelayed({ current.invalidate() }, 600)
  }

  private fun refreshWebViewSurface(current: WebView) {
    current.invalidate()
    current.evaluateJavascript(
      "(function(){try{var x=window.scrollX||0,y=window.scrollY||0;" +
        "window.scrollTo(x,y+1);window.scrollTo(x,y);" +
        "window.dispatchEvent(new Event('resize'));}catch(e){}})();",
      null,
    )
  }

  override fun showWebFullscreenView(
    view: View,
    callback: WebChromeClient.CustomViewCallback,
  ): Boolean = fullscreenController.show(view, callback)

  override fun hideWebFullscreenView(notifyWebView: Boolean): Boolean =
    hideFullscreen(notifyWebView)

  private fun hideFullscreen(notifyWebView: Boolean): Boolean =
    fullscreenController.hide(notifyWebView)
}
