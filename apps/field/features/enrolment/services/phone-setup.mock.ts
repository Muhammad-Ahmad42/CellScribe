import { deviceSessionFixtures } from "@/lib/session/mocks/device-session.fixtures";
import { runMock } from "@/lib/mock/run-mock";

export async function makeDeviceToken(): Promise<string> {
  return deviceSessionFixtures.deviceToken;
}

export async function makeIdempotencyKey(): Promise<string> {
  return "019a9a30-0000-7000-8000-000000000001";
}

export function createEncryptedStore(): Promise<void> {
  return runMock(() => undefined, {
    setupFailed: {
      type: "/problems/storage",
      title: "Couldn't write to the phone's storage",
      status: 0,
    },
  });
}

// The phone's set-up on mock data: a fixed device token and idempotency key, and the encrypted store's failure scenario.
