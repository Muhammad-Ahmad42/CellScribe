import type { Phone } from "../phone-schema";

const pixel8: Phone = {
  model: "Pixel 8",
  os_version: "14",
  platform: "android",
  app_version: "1.2.0",
  screen_lock: "secret",
  is_connected: true,
};

export const phoneFixtures = {
  pixel8,
  noScreenLock: { ...pixel8, screen_lock: "none" },
  offline: { ...pixel8, is_connected: false },
} satisfies Record<string, Phone>;
// Phone fixtures: a Pixel 8 on Android 14 with a screen lock, the same with none, and offline.
