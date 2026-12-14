import type { NotificationPermission } from "../schemas/settings";

export const notificationFixtures = {
  granted: "granted",
  denied: "denied",
  undetermined: "undetermined",
} satisfies Record<string, NotificationPermission>;
// The three notification permission states K9 shows.
