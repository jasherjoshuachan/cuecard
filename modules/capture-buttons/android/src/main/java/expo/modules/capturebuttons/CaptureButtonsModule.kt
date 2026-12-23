package expo.modules.capturebuttons

import android.view.KeyEvent
import android.view.Window
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Volume keys (and Bluetooth selfie remotes, which send volume-up) as a shutter while enabled.
 * Wraps the activity window's callback, so no generated Android file has to change.
 * Presses are consumed, so the volume does not change while recording controls are on screen.
 */
class CaptureButtonsModule : Module() {
  private var wrapped: Window? = null
  private var original: Window.Callback? = null

  private val shutterKeys = setOf(KeyEvent.KEYCODE_VOLUME_UP, KeyEvent.KEYCODE_VOLUME_DOWN, KeyEvent.KEYCODE_CAMERA)

  override fun definition() = ModuleDefinition {
    Name("CaptureButtons")
    Events("onPress")

    Function("isSupported") { true }

    AsyncFunction("enable") {
      wrap()
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("disable") {
      unwrap()
    }.runOnQueue(Queues.MAIN)

    OnActivityDestroys { wrapped = null; original = null }
  }

  private fun wrap() {
    val window = appContext.currentActivity?.window ?: return
    if (wrapped === window) return
    unwrap()
    val base = window.callback ?: return
    window.callback = object : Window.Callback by base {
      override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (event.keyCode !in shutterKeys) return base.dispatchKeyEvent(event)
        if (event.action == KeyEvent.ACTION_UP && !event.isCanceled) sendEvent("onPress", mapOf<String, Any>())
        return true
      }
    }
    wrapped = window
    original = base
  }

  private fun unwrap() {
    val w = wrapped ?: return
    original?.let { w.callback = it }
    wrapped = null
    original = null
  }
}
