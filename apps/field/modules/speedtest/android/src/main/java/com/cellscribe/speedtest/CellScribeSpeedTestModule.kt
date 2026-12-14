package com.cellscribe.speedtest

import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean

class CellScribeSpeedTestModule : Module() {
  private val worker = Executors.newSingleThreadExecutor()
  private val cancelled = AtomicBoolean(false)
  @Volatile private var probe: SpeedProbe? = null

  override fun definition() = ModuleDefinition {
    Name("CellScribeSpeedTest")
    Events("progress")
    AsyncFunction("run") { kind: String, server: String, token: String?, promise: Promise ->
      start(kind, server, token, promise)
    }
    Function("cancel") { cancel() }
    OnDestroy {
      cancel()
      worker.shutdownNow()
    }
  }

  private fun start(kind: String, server: String, token: String?, promise: Promise) {
    cancelled.set(false)
    val next = SpeedProbe(server, token)
    probe = next
    worker.execute {
      try {
        promise.resolve(SpeedRun(next, cancelled) { elapsed, duration, live -> progress(elapsed, duration, live) }.run(kind))
      } catch (error: RuntimeException) {
        promise.reject("ERR_SPEED_TEST", error.message ?: "Speed test failed", error)
      } finally {
        probe = null
      }
    }
  }

  private fun progress(elapsed: Int, duration: Int, live: Double?) {
    sendEvent("progress", mapOf("elapsed_s" to elapsed, "duration_s" to duration, "live_value" to live))
  }

  private fun cancel() {
    cancelled.set(true)
    probe?.cancel()
  }
}
// The speed-test module: runs one test at a time on a worker thread, sends its progress, and resolves with the outcome or the stop reason.
