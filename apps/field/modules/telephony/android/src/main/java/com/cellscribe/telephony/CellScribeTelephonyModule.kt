package com.cellscribe.telephony

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.telephony.CellInfo
import android.telephony.TelephonyManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.concurrent.Executor

class CellScribeTelephonyModule : Module() {
  private val handler = Handler(Looper.getMainLooper())
  private val executor = Executor { handler.post(it) }
  private val mode = ModeTracker(executor)
  private var everyMs = DEFAULT_EVERY_MS
  private var running = false

  private val tick = object : Runnable {
    override fun run() {
      if (!running) return
      sample()
      handler.postDelayed(this, everyMs)
    }
  }

  override fun definition() = ModuleDefinition {
    Name("CellScribeTelephony")
    Events("sample", "failure")
    Function("isAvailable") { available() }
    Function("start") { intervalMs: Int -> handler.post { begin(intervalMs.toLong()) } }
    Function("stop") { handler.post { end() } }
    OnDestroy { handler.post { end() } }
  }

  private fun context(): Context? = appContext.reactContext

  private fun manager(): TelephonyManager? =
    context()?.getSystemService(Context.TELEPHONY_SERVICE) as? TelephonyManager

  private fun available(): Boolean {
    val context = context() ?: return false
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q || manager() == null) return false
    return context.packageManager.hasSystemFeature(PackageManager.FEATURE_TELEPHONY)
  }

  private fun begin(intervalMs: Long) {
    if (running) return
    everyMs = intervalMs.coerceAtLeast(MIN_EVERY_MS)
    val context = context()
    val manager = manager()
    if (!available() || context == null || manager == null) return fail(UNAVAILABLE)
    running = true
    mode.start(context, manager)
    handler.post(tick)
  }

  private fun end() {
    running = false
    handler.removeCallbacks(tick)
    mode.stop(manager())
  }

  private fun sample() {
    val context = context() ?: return fail(UNAVAILABLE)
    val manager = manager() ?: return fail(UNAVAILABLE)
    if (!granted(context, Manifest.permission.ACCESS_FINE_LOCATION)) return fail(PERMISSION)
    try {
      manager.requestCellInfoUpdate(executor, object : TelephonyManager.CellInfoCallback() {
        override fun onCellInfo(cells: MutableList<CellInfo>) = emit(context, cells)
        override fun onError(errorCode: Int, detail: Throwable?) = emit(context, manager.allCellInfo ?: emptyList())
      })
    } catch (_: SecurityException) {
      fail(PERMISSION)
    }
  }

  private fun emit(context: Context, cells: List<CellInfo>) {
    if (!running) return
    sendEvent("sample", CellReader(mode.isNsa(), mode.missingReason(context)).read(cells))
  }

  private fun fail(problem: Map<String, Any?>) {
    sendEvent("failure", problem)
  }

  private fun granted(context: Context, permission: String): Boolean =
    context.checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED

  companion object {
    private const val DEFAULT_EVERY_MS = 1000L
    private const val MIN_EVERY_MS = 500L
    private val UNAVAILABLE = mapOf("type" to "/problems/radio-unavailable", "title" to "Radio unavailable", "status" to 0)
    private val PERMISSION = mapOf("type" to "/problems/radio-permission", "title" to "Precise location needed", "status" to 0)
  }
}
// The telephony module: samples the serving and neighbour cells on an interval and sends each reading, or a failure, to JavaScript.
