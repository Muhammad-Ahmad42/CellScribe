import * as Location from "expo-location";
import { Linking, PermissionsAndroid, Platform } from "react-native";

import { SESSION_LOCATION_TASK } from "@/lib/sync/background";
import { recordingNotice } from "@/lib/sync/services/notify.device";
import { distanceTravelled, resetTrack } from "@/lib/sync/track";

import type { LocationAccess, PhoneStateAccess } from "./location.mock";

const PHONE_STATE = PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE;
const EVERY_MS = 5000;
const EVERY_M = 5;

function accessOf(
  permission: Location.LocationPermissionResponse,
): LocationAccess {
  if (permission.granted)
    return permission.android?.accuracy === "coarse"
      ? "approximate"
      : "granted";
  return permission.canAskAgain ? "ask" : "refused";
}

export async function checkLocation(): Promise<LocationAccess> {
  if (!(await Location.hasServicesEnabledAsync())) return "off";
  return accessOf(await Location.getForegroundPermissionsAsync());
}

export async function requestLocation(): Promise<LocationAccess> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!(await Location.hasServicesEnabledAsync())) return "off";
  const access = accessOf(permission);
  return access === "ask" ? "refused" : access;
}

export async function checkPhoneState(): Promise<PhoneStateAccess> {
  if (Platform.OS !== "android") return "refused";
  return (await PermissionsAndroid.check(PHONE_STATE)) ? "granted" : "ask";
}

export async function requestPhoneState(): Promise<PhoneStateAccess> {
  if (Platform.OS !== "android") return "refused";
  const answer = await PermissionsAndroid.request(PHONE_STATE);
  return answer === PermissionsAndroid.RESULTS.GRANTED ? "granted" : "refused";
}

export async function openSettings(): Promise<void> {
  await Linking.openSettings();
}

export async function startTracking(): Promise<void> {
  if ((await checkLocation()) !== "granted") return;
  if (await Location.hasStartedLocationUpdatesAsync(SESSION_LOCATION_TASK))
    return;
  resetTrack();
  await Location.startLocationUpdatesAsync(SESSION_LOCATION_TASK, {
    accuracy: Location.Accuracy.BestForNavigation,
    timeInterval: EVERY_MS,
    distanceInterval: EVERY_M,
    pausesUpdatesAutomatically: false,
    foregroundService: { ...recordingNotice(), killServiceOnDestroy: true },
  });
}

export async function stopTracking(): Promise<void> {
  const started = await Location.hasStartedLocationUpdatesAsync(
    SESSION_LOCATION_TASK,
  ).catch(() => false);
  if (started) await Location.stopLocationUpdatesAsync(SESSION_LOCATION_TASK);
}

export async function distanceSince(startedAt: string): Promise<number> {
  return startedAt ? distanceTravelled() : 0;
}
// Location through expo-location: permissions, phone state, and the foreground service that records the track while a session runs.
