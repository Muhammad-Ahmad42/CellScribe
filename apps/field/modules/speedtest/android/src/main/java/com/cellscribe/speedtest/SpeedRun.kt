package com.cellscribe.speedtest

import java.io.IOException
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.math.abs
import kotlin.math.roundToLong

typealias Progress = (elapsedS: Int, durationS: Int, liveValue: Double?) -> Unit

class SpeedRun(
  private val probe: SpeedProbe,
  private val cancelled: AtomicBoolean,
  private val progress: Progress,
) {
  fun run(kind: String): Map<String, Any?> = try {
    when (kind) {
      "latency" -> latency()
      "download" -> throughput(DOWNLOAD_S, probe::download)
      "upload" -> throughput(UPLOAD_S, probe::upload)
      "web" -> web()
      else -> stopped("server_unreachable")
    }
  } catch (error: IOException) {
    stopped(if (cancelled.get()) "stopped_by_you" else probe.reasonFor(error))
  }

  private fun latency(): Map<String, Any?> {
    val started = System.nanoTime()
    val times = mutableListOf<Long>()
    while (!cancelled.get() && seconds(started) < LATENCY_S && times.size < PINGS) {
      times.add(probe.ping())
      progress(seconds(started).toInt().coerceAtMost(LATENCY_S), LATENCY_S, times.last().toDouble())
    }
    if (cancelled.get()) return stopped("stopped_by_you")
    if (times.isEmpty()) return stopped("timed_out")
    val jitter = times.zipWithNext { first, second -> abs(second - first) }.average()
    return done(times.average().roundToLong().toDouble(), if (jitter.isNaN()) 0.0 else round1(jitter))
  }

  private fun throughput(
    duration: Int,
    transfer: (() -> Boolean, (Int) -> Unit) -> Unit,
  ): Map<String, Any?> {
    val started = System.nanoTime()
    var bytes = 0L
    var shown = 0
    val shouldStop = { cancelled.get() || seconds(started) >= duration }
    while (!shouldStop()) {
      transfer(shouldStop) { count ->
        bytes += count
        val second = seconds(started).toInt()
        if (second > shown) {
          shown = second
          progress(second.coerceAtMost(duration), duration, round1(mbps(bytes, started)))
        }
      }
    }
    if (cancelled.get()) return stopped("stopped_by_you")
    if (bytes == 0L) return stopped("timed_out")
    return done(round1(mbps(bytes, started)), null)
  }

  private fun web(): Map<String, Any?> {
    val value = probe.webSeconds()
    if (cancelled.get()) return stopped("stopped_by_you")
    progress(WEB_S, WEB_S, round1(value))
    return done(round1(value), null)
  }

  private fun mbps(bytes: Long, started: Long): Double =
    bytes * BITS_PER_BYTE / seconds(started).coerceAtLeast(MIN_SECONDS) / BITS_PER_MEGABIT

  private fun seconds(started: Long): Double = (System.nanoTime() - started) / NANOS_PER_S

  private fun round1(value: Double): Double = (value * 10).roundToLong() / 10.0

  private fun done(value: Double, jitter: Double?): Map<String, Any?> =
    mapOf("state" to "done", "value" to value, "jitter_ms" to jitter, "stop_reason" to null)

  private fun stopped(reason: String): Map<String, Any?> =
    mapOf("state" to "stopped", "value" to null, "jitter_ms" to null, "stop_reason" to reason)

  companion object {
    private const val LATENCY_S = 3
    private const val DOWNLOAD_S = 15
    private const val UPLOAD_S = 15
    private const val WEB_S = 2
    private const val PINGS = 10
    private const val BITS_PER_BYTE = 8.0
    private const val BITS_PER_MEGABIT = 1_000_000.0
    private const val MIN_SECONDS = 0.001
    private const val NANOS_PER_S = 1_000_000_000.0
  }
}
// One speed test: latency and jitter from pings, download and upload in Mbit/s over a fixed time, or the web page's load time.
