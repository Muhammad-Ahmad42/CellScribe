import { z } from "zod";

export type { DistanceUnit } from "@/lib/preferences/preferences-schema";

export const speedTestServerSchema = z.object({
  name: z.string(),
  url: z.string(),
});

export const deviceDetailsSchema = z.object({
  speed_test_server: speedTestServerSchema.nullable(),
  enrolled_at: z.string(),
  server_name: z.string(),
});

export const licenceSchema = z.object({
  name: z.string(),
  version: z.string(),
  licence: z.string(),
  text: z.string(),
});

export const NOTIFICATION_PERMISSIONS = [
  "granted",
  "denied",
  "undetermined",
] as const;

export type DeviceDetails = z.infer<typeof deviceDetailsSchema>;
export type CachedDetails = DeviceDetails & { checked_at: string };
export type Licence = z.infer<typeof licenceSchema>;
export type NotificationPermission = (typeof NOTIFICATION_PERMISSIONS)[number];
// K9's data shapes: the extra fields of GET /v1/devices/me, the licence notices, the distance preference and the notification permission.
