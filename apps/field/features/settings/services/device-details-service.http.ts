import { http } from "@/lib/http/client";

import { deviceDetailsSchema, type CachedDetails } from "../schemas/settings";

let cached: CachedDetails | null = null;

export async function readCachedDetails(): Promise<CachedDetails | null> {
  return cached;
}

export async function readDeviceDetails(): Promise<CachedDetails> {
  const response = await http.get<unknown>("/v1/devices/me");
  cached = {
    ...deviceDetailsSchema.parse(response.data),
    checked_at: new Date().toISOString(),
  };
  return cached;
}
// K9's device details from GET /v1/devices/me; the cache stays in memory until 7.2 brings the local store.
