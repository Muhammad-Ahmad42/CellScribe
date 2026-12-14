import { z } from "zod";

export const speedTestPassSchema = z.object({
  name: z.string().min(1),
  url: z.string().min(1),
  token: z.string().min(1),
  expires_at: z.string(),
});

export const deviceSessionSchema = z.object({
  device_id: z.string(),
  person: z.object({ id: z.string(), name: z.string(), role: z.string() }),
  workspace: z.object({ id: z.string(), name: z.string(), zone: z.string() }),
  device_name: z.string(),
  capabilities: z.array(z.string()),
  flags: z.array(z.string()),
  min_app_version: z.string(),
  server_time: z.string(),
  speed_test_server: speedTestPassSchema.nullable().optional(),
});

export type DeviceSession = z.infer<typeof deviceSessionSchema>;
export type SpeedTestPass = z.infer<typeof speedTestPassSchema>;

export type RemovalNotice =
  | { reason: "revoked"; workspaceName: string; deletedCount: number }
  | { reason: "signedOut" };

export type SessionStatus =
  "loading" | "signedOut" | "enrolled" | "expired" | "tooOld";

export type VaultContents = {
  server: string | null;
  deviceToken: string | null;
  session: DeviceSession | null;
  notice: RemovalNotice | null;
};
// The device session from GET /v1/devices/me with its speed-test pass, the removal notice, the guard's statuses, and what the vault holds.
