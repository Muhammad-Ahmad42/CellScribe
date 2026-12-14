import * as Device from "expo-device";
import * as LocalAuthentication from "expo-local-authentication";
import * as Network from "expo-network";
import { Platform } from "react-native";

import { appVersion } from "@/lib/config/app-config";

import type { Phone, ScreenLock } from "../phone-schema";

const { SecurityLevel } = LocalAuthentication;

function lockFor(level: LocalAuthentication.SecurityLevel): ScreenLock {
  if (level === SecurityLevel.BIOMETRIC_STRONG) return "biometric_strong";
  if (level === SecurityLevel.BIOMETRIC_WEAK) return "biometric_weak";
  return level === SecurityLevel.SECRET ? "secret" : "none";
}

async function readScreenLock(): Promise<ScreenLock> {
  try {
    return lockFor(await LocalAuthentication.getEnrolledLevelAsync());
  } catch {
    return "none";
  }
}

async function readConnected(): Promise<boolean> {
  try {
    return (await Network.getNetworkStateAsync()).isConnected ?? true;
  } catch {
    return true;
  }
}

export async function readPhone(): Promise<Phone> {
  const [screenLock, connected] = await Promise.all([
    readScreenLock(),
    readConnected(),
  ]);
  return {
    model: Device.modelName ?? "Unknown phone",
    os_version:
      `${Platform.OS === "ios" ? "iOS" : "Android"} ${Device.osVersion ?? ""}`.trim(),
    platform: Platform.OS === "ios" ? "ios" : "android",
    app_version: appVersion,
    screen_lock: screenLock,
    is_connected: connected,
  };
}
// The phone's own facts: model and OS from expo-device, the screen lock from expo-local-authentication (P90), the link from expo-network.
