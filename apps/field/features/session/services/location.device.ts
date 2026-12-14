import { Linking } from "react-native";

import type { LocationAccess, PhoneStateAccess } from "./location.mock";

const NOT_YET = "ask" as const;

export async function checkLocation(): Promise<LocationAccess> {
  return NOT_YET;
}

export async function requestLocation(): Promise<LocationAccess> {
  return "refused";
}

export async function checkPhoneState(): Promise<PhoneStateAccess> {
  return NOT_YET;
}

export async function requestPhoneState(): Promise<PhoneStateAccess> {
  return "refused";
}

export async function openSettings(): Promise<void> {
  await Linking.openSettings();
}
export async function distanceSince(): Promise<number> {
  return 0;
}
// Location and phone-state permissions on the phone: a stub that refuses until expo-location joins the app (Phase 7).
