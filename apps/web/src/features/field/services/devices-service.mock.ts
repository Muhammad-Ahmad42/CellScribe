import { onMockControlsChanged, runMock } from "@/lib/mock";

import {
  issueMockCode,
  mockDevicePage,
  mockMembers,
  revokeMockDevice,
} from "../mocks/devices-mock-state";
import { DEVICES_SOURCE } from "../mocks/devices-source";
import { devicesEmpty, devicesMembers } from "../mocks/devices.fixtures";
import type { DevicesService } from "./devices-service";

export const devicesService: DevicesService = {
  list: (workspaceId, { cursor }) =>
    runMock(DEVICES_SOURCE, () => mockDevicePage(workspaceId, cursor), {
      empty: devicesEmpty,
    }),
  members: (workspaceId) =>
    runMock(DEVICES_SOURCE, () => mockMembers(workspaceId), {
      empty: { ...devicesMembers, data: [] },
    }),
  issueCode: (workspaceId, ownerId, { idempotencyKey }) =>
    runMock(DEVICES_SOURCE, () =>
      issueMockCode(workspaceId, ownerId, idempotencyKey),
    ),
  revoke: (workspaceId, deviceId) =>
    runMock(DEVICES_SOURCE, () => revokeMockDevice(workspaceId, deviceId)),
  subscribe: (listener) => onMockControlsChanged(listener, DEVICES_SOURCE),
};
// The mock devices service: one shared mock state behind J16's list, owner choices, one-time codes and revoking, under the field scenario.
