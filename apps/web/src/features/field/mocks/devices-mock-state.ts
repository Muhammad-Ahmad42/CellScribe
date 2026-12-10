import { now } from "@/lib/clock";
import { scenarioFor } from "@/lib/mock/controls";
import { problemFixtures } from "@/lib/mock";
import { mockMember } from "@/lib/session/mocks/mock-member";

import type {
  Device,
  DeviceCodeIssued,
  DeviceMembers,
  DevicePage,
} from "../schemas/devices-schema";
import {
  DEVICES_SOURCE,
  devicesProblems,
  devicesVariant,
  failDevices,
} from "./devices-source";
import {
  devicesLong,
  devicesMembers,
  devicesNoMembers,
  devicesSample,
  devicesSilent,
  newCodeOnce,
  PEOPLE,
  withheldIssue,
  withheldRevoke,
} from "./devices.fixtures";

const PAGE_SIZE = 50;
const CODE_LIFE_MS = 24 * 60 * 60 * 1000;

const revoked = new Set<string>();
const issuedKeys = new Set<string>();

export function resetMockDevices() {
  revoked.clear();
  issuedKeys.clear();
}

function member(workspaceId: string) {
  return mockMember(workspaceId) ?? failDevices(devicesProblems.notFound);
}

function baseRows(): { rows: Device[]; silent: number } {
  if (devicesVariant() === "devicesLong") {
    return { rows: structuredClone([...devicesLong]), silent: 0 };
  }
  const page =
    scenarioFor(DEVICES_SOURCE) === "partial" ? devicesSilent : devicesSample;
  return { rows: structuredClone(page.data), silent: page.silent_count };
}

function withheldFor(row: Device): Device {
  return { ...row, allowed_actions: [], withheld_actions: [withheldRevoke] };
}

export function mockDevicePage(
  workspaceId: string,
  cursor: string | null,
): DevicePage {
  const may = member(workspaceId).can("devices.manage");
  if (cursor && devicesVariant() === "devicesMoreFails") {
    failDevices(problemFixtures.timeout);
  }
  const { rows, silent } = baseRows();
  const kept = rows.filter(({ id }) => !revoked.has(id));
  const from = cursor ? Number.parseInt(cursor, 10) || 0 : 0;
  const slice = kept.slice(from, from + PAGE_SIZE);
  const next = from + PAGE_SIZE < kept.length ? String(from + PAGE_SIZE) : null;
  return {
    data: may ? slice : slice.map(withheldFor),
    next_cursor: next,
    total: kept.length,
    silent_count: silent,
    allowed_actions: may ? ["issue_code"] : [],
    withheld_actions: may ? [] : [withheldIssue],
  };
}

export function mockMembers(workspaceId: string): DeviceMembers {
  member(workspaceId);
  if (devicesVariant() === "devicesPeopleFail") {
    failDevices(problemFixtures.unavailable);
  }
  const none = devicesVariant() === "devicesNoPeople";
  return structuredClone(none ? devicesNoMembers : devicesMembers);
}

function checkWrite(workspaceId: string) {
  if (!member(workspaceId).can("devices.manage")) {
    failDevices(devicesProblems.forbidden);
  }
}

export function issueMockCode(
  workspaceId: string,
  ownerId: string,
  idempotencyKey: string,
): DeviceCodeIssued {
  checkWrite(workspaceId);
  const variant = devicesVariant();
  if (variant === "devicesIssueFails") failDevices(problemFixtures.unavailable);
  if (variant === "devicesIssueRateLimited") {
    failDevices(problemFixtures.rateLimited);
  }
  const owner = PEOPLE.find(({ id }) => id === ownerId);
  if (!owner) failDevices(devicesProblems.notFound);
  const replay = issuedKeys.has(idempotencyKey);
  issuedKeys.add(idempotencyKey);
  return {
    code: replay ? null : newCodeOnce,
    owner: { ...owner },
    expires_at: new Date(now() + CODE_LIFE_MS)
      .toISOString()
      .replace(".000", ""),
  };
}

export function revokeMockDevice(workspaceId: string, deviceId: string) {
  checkWrite(workspaceId);
  if (devicesVariant() === "devicesRevokeFails") {
    failDevices(problemFixtures.unavailable);
  }
  const found = baseRows().rows.some(({ id }) => id === deviceId);
  if (
    !found ||
    revoked.has(deviceId) ||
    devicesVariant() === "devicesRevokeGone"
  ) {
    failDevices(devicesProblems.notFound);
  }
  revoked.add(deviceId);
}
// Mock only: J16's devices per scenario and variant, paged by cursor, the caller's actions withheld, one-time codes, and revoking.
