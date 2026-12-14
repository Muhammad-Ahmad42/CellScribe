package com.cellscribe.telephony

import android.os.Build
import android.telephony.CellIdentityNr
import android.telephony.CellInfo
import android.telephony.CellInfoLte
import android.telephony.CellInfoNr
import android.telephony.CellSignalStrengthNr
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

class CellReader(private val nsa: Boolean, private val modeMissing: String?) {
  private val missing = mutableMapOf<String, String>()

  fun read(cells: List<CellInfo>): Map<String, Any?> {
    val nr = cells.firstOrNull { it.isRegistered && it is CellInfoNr } as CellInfoNr?
    val lte = cells.firstOrNull { it.isRegistered && it is CellInfoLte } as CellInfoLte?
    val serving = nr?.let { servingNr(it) } ?: lte?.let { servingLte(it) }
    val rat = if (nr != null) "nr" else if (lte != null) "lte" else "none"
    return mapOf(
      "taken_at" to now(),
      "rat" to rat,
      "mode" to modeOf(rat),
      "serving" to serving,
      "neighbours" to cells.filter { !it.isRegistered }.mapNotNull { neighbour(it) },
      "missing" to if (rat == "none") emptyMap() else missing.toMap(),
    )
  }

  private fun modeOf(rat: String): String = when {
    rat == "nr" -> "sa"
    rat == "none" -> "unknown"
    nsa -> "nsa"
    modeMissing != null -> "unknown".also { missing["mode"] = modeMissing }
    else -> "lte"
  }

  private fun servingNr(cell: CellInfoNr): Map<String, Any?> {
    val identity = cell.cellIdentity as CellIdentityNr
    val signal = cell.cellSignalStrength as CellSignalStrengthNr
    val arfcn = value("arfcn", identity.nrarfcn)
    val bands = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) identity.bands else null
    missing["cqi"] = "notReported"
    return mapOf(
      "name" to null, "pci" to identity.pci, "band" to BandLookup.nr(bands, arfcn),
      "arfcn" to arfcn, "tac" to value("tac", identity.tac), "cell_id" to longValue("cell_id", identity.nci),
      "rsrp" to value("rsrp", signal.ssRsrp), "rsrq" to value("rsrq", signal.ssRsrq),
      "sinr" to value("sinr", signal.ssSinr), "csi_rsrp" to value("csi_rsrp", signal.csiRsrp),
      "csi_rsrq" to value("csi_rsrq", signal.csiRsrq), "csi_sinr" to value("csi_sinr", signal.csiSinr),
      "cqi" to null, "timing_advance" to nrTimingAdvance(signal),
    )
  }

  private fun servingLte(cell: CellInfoLte): Map<String, Any?> {
    val identity = cell.cellIdentity
    val signal = cell.cellSignalStrength
    val earfcn = value("arfcn", identity.earfcn)
    val bands = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) identity.bands else null
    listOf("csi_rsrp", "csi_rsrq", "csi_sinr").forEach { missing[it] = "notReported" }
    return mapOf(
      "name" to null, "pci" to identity.pci, "band" to BandLookup.lte(bands, earfcn),
      "arfcn" to earfcn, "tac" to value("tac", identity.tac), "cell_id" to value("cell_id", identity.ci),
      "rsrp" to value("rsrp", signal.rsrp), "rsrq" to value("rsrq", signal.rsrq),
      "sinr" to value("sinr", signal.rssnr), "csi_rsrp" to null, "csi_rsrq" to null, "csi_sinr" to null,
      "cqi" to value("cqi", signal.cqi), "timing_advance" to value("timing_advance", signal.timingAdvance),
    )
  }

  private fun nrTimingAdvance(signal: CellSignalStrengthNr): Int? {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      missing["timing_advance"] = "needsAndroid14"
      return null
    }
    return value("timing_advance", signal.timingAdvanceMicros)
  }

  private fun neighbour(cell: CellInfo): Map<String, Any?>? = when (cell) {
    is CellInfoNr -> {
      val identity = cell.cellIdentity as CellIdentityNr
      val signal = cell.cellSignalStrength as CellSignalStrengthNr
      val bands = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) identity.bands else null
      row("nr", identity.pci, BandLookup.nr(bands, known(identity.nrarfcn)), signal.ssRsrp, signal.ssRsrq)
    }
    is CellInfoLte -> {
      val identity = cell.cellIdentity
      val bands = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) identity.bands else null
      val signal = cell.cellSignalStrength
      row("lte", identity.pci, BandLookup.lte(bands, known(identity.earfcn)), signal.rsrp, signal.rsrq)
    }
    else -> null
  }

  private fun row(rat: String, pci: Int, band: String, rsrp: Int, rsrq: Int): Map<String, Any?>? {
    if (known(pci) == null) return null
    return mapOf("rat" to rat, "pci" to pci, "band" to band, "name" to null, "rsrp" to known(rsrp), "rsrq" to known(rsrq))
  }

  private fun value(key: String, raw: Int): Int? = known(raw) ?: null.also { missing[key] = "notReported" }

  private fun longValue(key: String, raw: Long): Double? =
    if (raw == CellInfo.UNAVAILABLE_LONG) null.also { missing[key] = "notReported" } else raw.toDouble()

  private fun known(raw: Int): Int? = if (raw == CellInfo.UNAVAILABLE) null else raw

  private fun now(): String {
    val format = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US)
    format.timeZone = TimeZone.getTimeZone("UTC")
    return format.format(Date())
  }
}
// One radio reading from the phone's cell info: the registered NR or LTE cell, its neighbours, the 5G mode and why a value is missing.
