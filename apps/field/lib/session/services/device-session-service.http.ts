import { http } from "@/lib/http/client";

import { deviceSessionSchema, type DeviceSession } from "../session-schema";

export async function readDeviceSession(): Promise<DeviceSession> {
  const response = await http.get<unknown>("/v1/devices/me");
  return deviceSessionSchema.parse(response.data);
}

export async function signOutDevice(idempotencyKey: string): Promise<void> {
  await http.post("/v1/devices/me/sign-out", undefined, {
    headers: { "Idempotency-Key": idempotencyKey },
  });
}
// The device session read and the sign-out with its Idempotency-Key against the API; paths from 06c §5.4.
