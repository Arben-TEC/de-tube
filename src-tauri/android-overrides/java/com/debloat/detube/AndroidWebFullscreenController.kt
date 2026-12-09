package com.debloat.detube

import android.app.Activity
import android.content.pm.ActivityInfo
import android.graphics.Color
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.WebChromeClient
import android.widget.FrameLayout
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

interface AndroidWebFullscreenHost {
  fun showWebFullscreenView(view: View, callback: WebChromeClient.CustomViewCallback): Boolean
  fun hideWebFullscreenView(notifyWebView: Boolean): Boolean
}

/**
 * Implementa el fullscreen real que Wry/Tauri deja sin soportar en Android.
 * El WebChromeClient generado cancelaba la petición llamando a
 * `callback.onCustomViewHidden()`; aquí se monta la vista del reproductor
 * encima del contenido y se ocultan las barras del sistema.
 *
 * YouTube entrega la vista del reproductor para pantalla completa, pero en
 * vertical la deja encajada con bandas negras. La app nativa de YouTube gira a
 * horizontal en fullscreen, así que se hace lo mismo ignorando el bloqueo de
 * rotación del sistema; al salir se vuelve siempre a vertical.
 *
 * La vista se añade a un FrameLayout negro a pantalla completa, con
 * MATCH_PARENT real y solo el recorte de la cámara (displayCutout) como
 * padding. El zoom por pellizco se aplica desde JavaScript únicamente a la capa
 * del vídeo, para que los controles del reproductor no se amplíen con él.
 *
 * No se añade ningún botón flotante de volver: se sale con el gesto atrás del
 * sistema (que pasa por la Activity) o con los controles del propio reproductor.
 */
class AndroidWebFullscreenController(private val activity: Activity) {
  private var container: FrameLayout? = null
  private var callback: WebChromeClient.CustomViewCallback? = null

  fun show(view: View, callback: WebChromeClient.CustomViewCallback): Boolean {
    if (container != null) {
      callback.onCustomViewHidden()
      return false
    }
    val contentRoot =
      activity.findViewById<ViewGroup>(android.R.id.content) ?: return false

    val fullscreenView =
      FrameLayout(activity).apply {
        setBackgroundColor(Color.BLACK)
        layoutParams =
          FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT,
          )
      }

    fullscreenView.addView(
      view,
      FrameLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.MATCH_PARENT,
      ),
    )

    // En horizontal la cámara frontal ocupa un lateral: se respeta para que no
    // tape el vídeo. Las barras del sistema están ocultas, así que solo se
    // aplica el recorte de pantalla.
    ViewCompat.setOnApplyWindowInsetsListener(fullscreenView) { current, insets ->
      val cutout = insets.getInsets(WindowInsetsCompat.Type.displayCutout())
      val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
      val left = maxOf(cutout.left, bars.left)
      val top = maxOf(cutout.top, bars.top)
      val right = maxOf(cutout.right, bars.right)
      val bottom = maxOf(cutout.bottom, bars.bottom)
      current.setPadding(left, top, right, bottom)
      insets
    }
    ViewCompat.requestApplyInsets(fullscreenView)

    contentRoot.addView(fullscreenView)
    fullscreenView.bringToFront()

    container = fullscreenView
    this.callback = callback
    activity.window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    setSystemBarsHidden(true)

    // Rotación: SENSOR_LANDSCAPE respeta el sensor (izquierda/derecha) y evita
    // que un dispositivo mantenido en vertical se quede con el vídeo girado al
    // revés. Al salir se vuelve a vertical para seguir navegando cómodamente.
    activity.requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
    return true
  }

  /**
   * @param notifyWebView true cuando la app pide salir (botón atrás); false
   *   cuando la propia página ya salió y solo hay que desmontar la vista.
   */
  fun hide(notifyWebView: Boolean): Boolean {
    val frame = container ?: return false
    container = null

    frame.removeAllViews()
    (frame.parent as? ViewGroup)?.removeView(frame)

    activity.window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    setSystemBarsHidden(false)

    // Al salir de pantalla completa se vuelve siempre a vertical.
    activity.requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT

    val pending = callback
    callback = null
    if (notifyWebView) pending?.onCustomViewHidden()
    return true
  }

  private fun setSystemBarsHidden(hidden: Boolean) {
    val controller = WindowCompat.getInsetsController(activity.window, activity.window.decorView)
    controller.systemBarsBehavior =
      WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
    if (hidden) {
      controller.hide(WindowInsetsCompat.Type.systemBars())
    } else {
      controller.show(WindowInsetsCompat.Type.systemBars())
    }
  }
}
