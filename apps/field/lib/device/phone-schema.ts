export type ScreenLock =
  "none" | "secret" | "biometric_weak" | "biometric_strong";

export type Phone = {
  model: string;
  os_version: string;
  platform: "android" | "ios";
  app_version: string;
  screen_lock: ScreenLock;
  is_connected: boolean;
};
// What the phone reports about itself: model, OS, app version, screen lock and connection.
