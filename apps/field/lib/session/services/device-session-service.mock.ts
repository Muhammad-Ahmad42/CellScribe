import { problemFixtures } from "@/lib/mock/problem.fixtures";
import { runMock } from "@/lib/mock/run-mock";

import { deviceSessionFixtures } from "../mocks/device-session.fixtures";
import type { DeviceSession } from "../session-schema";

export function readDeviceSession(): Promise<DeviceSession> {
  return runMock(() => deviceSessionFixtures.enrolled, {
    error: problemFixtures.serverError,
    accessChanged: problemFixtures.forbidden,
    revoked: problemFixtures.deviceRevoked,
    deviceExpired: problemFixtures.deviceExpired,
    tooOld: problemFixtures.appTooOld,
    offline: problemFixtures.offline,
  });
}

export function signOutDevice(idempotencyKey: string): Promise<void> {
  return runMock(() => void idempotencyKey, {
    stale: problemFixtures.timeout,
    error: problemFixtures.serverError,
    offline: problemFixtures.offline,
    revoked: problemFixtures.deviceRevoked,
  });
}
// The device session read and sign-out on mock data, following the scenario menu; the sign-out times out under "stale".
