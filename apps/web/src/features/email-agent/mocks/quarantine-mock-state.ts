import { now } from "@/lib/clock";
import { variantFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { type MockMember, mockMember } from "@/lib/session/mocks/mock-member";

import type {
  AllowlistEntry,
  QuarantineItem,
  QuarantineReleaseAccepted,
} from "../schemas/quarantine-schema";
import { itemOf } from "./quarantine-build";
import { quarantineFixtures } from "./quarantine.fixtures";
import {
  failHeld,
  forcedReadProblem,
  forcedWriteProblem,
} from "./quarantine-problems";
import { isUnscanned } from "./quarantine-scan";
import {
  asSeenBy,
  CAPABILITY,
  ELSEWHERE,
  type HeldAction,
  type Released,
  releasedView,
} from "./quarantine-views";
import { REPLY_SOURCE } from "./reply-problems";

const mock = {
  held: structuredClone(quarantineFixtures.details),
  released: new Map<string, Released>(),
  allowed: new Map<string, AllowlistEntry>(),
  listeners: new Set<() => void>(),
};

export const releaseKeys = createMockIdempotency<QuarantineReleaseAccepted>();
export const allowKeys = createMockIdempotency<AllowlistEntry>();
export const removeKeys = createMockIdempotency<null>();

export function resetMockQuarantine() {
  mock.held = structuredClone(quarantineFixtures.details);
  mock.released.clear();
  mock.allowed.clear();
  for (const keys of [releaseKeys, allowKeys, removeKeys]) keys.reset();
}

export function subscribeMockQuarantine(listener: () => void) {
  mock.listeners.add(listener);
  return () => mock.listeners.delete(listener);
}

export const mockAllowedFromQuarantine = (): AllowlistEntry[] =>
  structuredClone([...mock.allowed.values()]);

const publish = () => [...mock.listeners].forEach((listener) => listener());

function member(workspaceId: string): MockMember {
  const found = mockMember(workspaceId);
  if (!found || workspaceId !== NORTH.id) return failHeld("notFound");
  return found;
}

const records = () =>
  variantFor(REPLY_SOURCE) === "quarantineLong"
    ? quarantineFixtures.longDetails()
    : mock.held;

export function mockQuarantineList(workspaceId: string): QuarantineItem[] {
  if (!member(workspaceId).can("quarantine.read"))
    failHeld("quarantineForbidden");
  if (forcedReadProblem() === "quarantineUnavailable") {
    failHeld("quarantineUnavailable");
  }
  return records()
    .filter(({ id }) => !mock.released.has(id))
    .map(itemOf);
}

export function mockQuarantineGet(workspaceId: string, emailId: string) {
  const who = member(workspaceId);
  if (!who.can("quarantine.read")) failHeld("quarantineForbidden");
  const forced = forcedReadProblem();
  if (forced) failHeld(forced);
  const email = records().find(({ id }) => id === emailId);
  if (!email) return failHeld("notFound");
  const done = mock.released.get(emailId);
  if (variantFor(REPLY_SOURCE) === "quarantineReleasedElsewhere") {
    return releasedView(email, ELSEWHERE);
  }
  if (done) return releasedView(email, done);
  return asSeenBy(email, who, mock.allowed.has(email.from.address));
}

function writable(workspaceId: string, emailId: string, action: HeldAction) {
  const who = member(workspaceId);
  const forced = forcedWriteProblem();
  if (forced) failHeld(forced);
  if (!who.can(CAPABILITY[action])) failHeld("quarantineForbidden");
  const email = mock.held.find(({ id }) => id === emailId);
  if (!email) return failHeld("notFound");
  if (mock.released.has(emailId)) failHeld("quarantineAlreadyHandled");
  return { who, email };
}

export function releaseMockEmail(workspaceId: string, emailId: string) {
  const { who, email } = writable(workspaceId, emailId, "release");
  if (email.reasons.includes("infected")) failHeld("quarantineInfected");
  if (isUnscanned(email)) failHeld("quarantineNotScanned");
  const by = { id: who.userId, name: who.userName };
  const done = { by, at: new Date(now()).toISOString() };
  mock.released.set(emailId, done);
  publish();
  return {
    email_id: emailId,
    released_by: by,
    released_at: done.at,
    job: { id: "1851" },
  } satisfies QuarantineReleaseAccepted;
}

export function allowMockSender(workspaceId: string, emailId: string) {
  const { who, email } = writable(workspaceId, emailId, "allow_sender");
  const held = mock.allowed.get(email.from.address);
  if (held) return held;
  const entry = {
    id: "019a8d27-8b9c-7d0e-9f1a-2b3c4d5e6f01",
    pattern: email.from.address,
    added_by: { id: who.userId, name: who.userName },
    added_at: new Date(now()).toISOString(),
  } satisfies AllowlistEntry;
  mock.allowed.set(email.from.address, entry);
  publish();
  return entry;
}

export function removeMockEmail(workspaceId: string, emailId: string) {
  writable(workspaceId, emailId, "delete");
  mock.held = mock.held.filter(({ id }) => id !== emailId);
  publish();
  return null;
}
// Mock only: the held emails as the API holds them, seen by the signed-in role; a release or a deletion takes an email off the list.
