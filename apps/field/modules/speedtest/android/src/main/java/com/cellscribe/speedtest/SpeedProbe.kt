package com.cellscribe.speedtest

import java.io.IOException
import java.net.HttpURLConnection
import java.net.SocketTimeoutException
import java.net.URL
import java.net.UnknownHostException
import kotlin.random.Random

class SpeedProbe(private val server: String, private val token: String?) {
  @Volatile private var current: HttpURLConnection? = null
  private val piece = Random.nextBytes(PIECE_BYTES)

  fun ping(): Long {
    val started = System.nanoTime()
    val connection = open("backend/empty.php?r=${Random.nextLong()}", "GET")
    connection.inputStream.use { it.readBytes() }
    return (System.nanoTime() - started) / NANOS_PER_MS
  }

  fun download(shouldStop: () -> Boolean, onBytes: (Int) -> Unit) {
    val connection = open("backend/garbage.php?ckSize=$DOWNLOAD_MB&r=${Random.nextLong()}", "GET")
    val buffer = ByteArray(PIECE_BYTES)
    connection.inputStream.use { stream ->
      while (!shouldStop()) {
        val count = stream.read(buffer)
        if (count < 0) break
        onBytes(count)
      }
    }
    connection.disconnect()
  }

  fun upload(shouldStop: () -> Boolean, onBytes: (Int) -> Unit) {
    val connection = open("backend/empty.php?r=${Random.nextLong()}", "POST")
    connection.doOutput = true
    connection.setChunkedStreamingMode(PIECE_BYTES)
    connection.outputStream.use { stream ->
      repeat(UPLOAD_PIECES) {
        if (shouldStop()) return@use
        stream.write(piece)
        onBytes(piece.size)
      }
    }
    connection.inputStream.use { it.readBytes() }
  }

  fun webSeconds(): Double {
    val started = System.nanoTime()
    val connection = open("webtest/", "GET")
    connection.inputStream.use { it.readBytes() }
    return (System.nanoTime() - started) / NANOS_PER_S
  }

  fun cancel() {
    current?.disconnect()
  }

  fun reasonFor(error: IOException): String = when (error) {
    is UnknownHostException -> "no_connection"
    is SocketTimeoutException -> "timed_out"
    else -> "server_unreachable"
  }

  private fun open(path: String, method: String): HttpURLConnection {
    val base = if (server.endsWith("/")) server else "$server/"
    val connection = URL(base + path).openConnection() as HttpURLConnection
    connection.requestMethod = method
    connection.connectTimeout = TIMEOUT_MS
    connection.readTimeout = TIMEOUT_MS
    connection.useCaches = false
    connection.setRequestProperty("Cache-Control", "no-store")
    if (token != null && base.startsWith("https://")) connection.setRequestProperty("Authorization", "Bearer $token")
    current = connection
    if (connection.responseCodeOrNull(method) in FAILED) throw IOException("HTTP ${connection.responseCode}")
    return connection
  }

  private fun HttpURLConnection.responseCodeOrNull(method: String): Int? =
    if (method == "GET") responseCode else null

  companion object {
    private const val PIECE_BYTES = 64 * 1024
    private const val UPLOAD_PIECES = 64
    private const val DOWNLOAD_MB = 25
    private const val TIMEOUT_MS = 5000
    private const val NANOS_PER_MS = 1_000_000L
    private const val NANOS_PER_S = 1_000_000_000.0
    private val FAILED = 400..599
  }
}
// HTTP probes against the LibreSpeed server: a ping, a download and an upload stream, the web test page, and why a probe failed.
