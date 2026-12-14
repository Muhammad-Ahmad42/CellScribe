package com.cellscribe.telephony

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.telephony.PhoneStateListener
import android.telephony.TelephonyCallback
import android.telephony.TelephonyDisplayInfo
import android.telephony.TelephonyManager
import java.util.concurrent.Executor

class ModeTracker(private val executor: Executor) {
  @Volatile private var overrideType: Int? = null
  private var callback: TelephonyCallback? = null
  private var listener: PhoneStateListener? = null

  fun start(context: Context, manager: TelephonyManager) {
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) startCallback(manager)
      else if (Build.VERSION.SDK_INT == Build.VERSION_CODES.R && phoneStateGranted(context)) startListener(manager)
    } catch (_: SecurityException) {
      overrideType = null
    }
  }

  fun stop(manager: TelephonyManager?) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) callback?.let { manager?.unregisterTelephonyCallback(it) }
    listener?.let { manager?.listen(it, PhoneStateListener.LISTEN_NONE) }
    callback = null
    listener = null
    overrideType = null
  }

  fun missingReason(context: Context): String? = when {
    Build.VERSION.SDK_INT < Build.VERSION_CODES.R -> "needsAndroid11"
    overrideType == null && !phoneStateGranted(context) -> "needsPhoneState"
    else -> null
  }

  fun isNsa(): Boolean = overrideType in NSA_TYPES

  private fun startCallback(manager: TelephonyManager) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return
    val next = object : TelephonyCallback(), TelephonyCallback.DisplayInfoListener {
      override fun onDisplayInfoChanged(info: TelephonyDisplayInfo) {
        overrideType = info.overrideNetworkType
      }
    }
    manager.registerTelephonyCallback(executor, next)
    callback = next
  }

  @Suppress("DEPRECATION")
  private fun startListener(manager: TelephonyManager) {
    val next = object : PhoneStateListener(executor) {
      override fun onDisplayInfoChanged(info: TelephonyDisplayInfo) {
        overrideType = info.overrideNetworkType
      }
    }
    manager.listen(next, PhoneStateListener.LISTEN_DISPLAY_INFO_CHANGED)
    listener = next
  }

  private fun phoneStateGranted(context: Context): Boolean =
    context.checkSelfPermission(Manifest.permission.READ_PHONE_STATE) == PackageManager.PERMISSION_GRANTED

  companion object {
    private val NSA_TYPES = setOf(
      TelephonyDisplayInfo.OVERRIDE_NETWORK_TYPE_NR_NSA,
      TelephonyDisplayInfo.OVERRIDE_NETWORK_TYPE_NR_ADVANCED,
      4,
    )
  }
}
// The 5G mode from the display info: NSA when the phone shows 5G over an LTE anchor, or why the mode is unknown.
