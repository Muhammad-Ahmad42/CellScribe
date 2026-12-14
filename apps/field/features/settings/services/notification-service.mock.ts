import { Linking } from "react-native";

import { currentScenario } from "@/lib/mock/scenario-store";

import { notificationFixtures } from "../mocks/notifications.fixtures";
import type { NotificationPermission } from "../schemas/settings";

let asked: NotificationPermission | null = null;

export async function readPermission(): Promise<NotificationPermission> {
  if (asked) return asked;
  const scenario = currentScenario();
  if (scenario === "noPermission") return notificationFixtures.denied;
  if (scenario === "empty") return notificationFixtures.undetermined;
  return notificationFixtures.granted;
}

export async function requestPermission(): Promise<NotificationPermission> {
  asked =
    currentScenario() === "noPermission"
      ? notificationFixtures.denied
      : notificationFixtures.granted;
  return asked;
}

export async function openSystemSettings(): Promise<void> {
  await Linking.openSettings();
}

export function resetMockPermission(): void {
  asked = null;
}
// The notification permission on mock data: denied under "noPermission", not asked under "empty"; expo-notifications comes with 7.2.
