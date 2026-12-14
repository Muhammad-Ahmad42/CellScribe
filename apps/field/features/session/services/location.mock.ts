import { wait } from "@/lib/mock/run-mock";

import { db, environmentNow } from "./context-service.mock";

export type LocationAccess =
  "granted" | "ask" | "refused" | "approximate" | "off";
export type PhoneStateAccess = "granted" | "ask" | "refused";

let answers: {
  key: string;
  location?: LocationAccess;
  phone?: PhoneStateAccess;
} = { key: "" };

function remembered() {
  const key = db().key;
  if (answers.key !== key) answers = { key };
  return answers;
}

export async function checkLocation(): Promise<LocationAccess> {
  await wait(0);
  return remembered().location ?? environmentNow().location;
}

export async function requestLocation(): Promise<LocationAccess> {
  await wait(0);
  remembered().location = "granted";
  return "granted";
}

export async function checkPhoneState(): Promise<PhoneStateAccess> {
  await wait(0);
  return remembered().phone ?? environmentNow().phone_state;
}

export async function requestPhoneState(): Promise<PhoneStateAccess> {
  await wait(0);
  remembered().phone = "granted";
  return "granted";
}

export async function openSettings(): Promise<void> {
  await wait(0);
}
export async function startTracking(): Promise<void> {
  await wait(0);
}

export async function stopTracking(): Promise<void> {
  await wait(0);
}

export async function distanceSince(startedAt: string): Promise<number> {
  await wait(0);
  return Math.round(((Date.now() - Date.parse(startedAt)) / 1000) * 8);
}
// Location and phone-state permissions on mock data: each fixture's answer, a granted request remembered, and settings that change nothing.
