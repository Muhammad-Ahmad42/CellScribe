import { now } from "@/lib/clock";
import { scenarioFor, variantFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";
import { mockMember } from "@/lib/session/mocks/mock-member";

import type { AlertRulePage, SchedulePage } from "../schemas/schedules-schema";
import { alertRulesFixtures } from "./alert-rules.fixtures";
import { schedulesFixtures } from "./schedules.fixtures";
import {
  SCHEDULES_ALL_PAUSED,
  SCHEDULES_NO_RULES,
  SCHEDULES_SOURCE,
} from "./schedules-variants";

type Kind = "schedules" | "rules";
type Pages = { schedules: SchedulePage; rules: AlertRulePage };

const stored = new Map<string, Pages[Kind]>();
export const scheduleKeys = createMockIdempotency<unknown>();

export function resetMockSchedules() {
  stored.clear();
  scheduleKeys.reset();
}

const keyOf = (workspaceId: string, kind: Kind) =>
  [
    workspaceId,
    kind,
    scenarioFor(SCHEDULES_SOURCE),
    variantFor(SCHEDULES_SOURCE) ?? "",
  ].join("|");

function fixtureOf<K extends Kind>(kind: K): Pages[K] {
  const variant = variantFor(SCHEDULES_SOURCE);
  if (kind === "schedules") {
    const paused = variant === SCHEDULES_ALL_PAUSED;
    return (
      paused ? schedulesFixtures.allPaused : schedulesFixtures.northRegion
    ) as Pages[K];
  }
  const none = variant === SCHEDULES_NO_RULES;
  return (
    none ? alertRulesFixtures.empty : alertRulesFixtures.northRegion
  ) as Pages[K];
}

export function heldPage<K extends Kind>(
  workspaceId: string,
  kind: K,
): Pages[K] {
  const held = stored.get(keyOf(workspaceId, kind)) as Pages[K] | undefined;
  return structuredClone(held ?? fixtureOf(kind));
}

export function storePage<K extends Kind>(
  workspaceId: string,
  kind: K,
  page: Pages[K],
) {
  stored.set(keyOf(workspaceId, kind), structuredClone(page));
}

export function pausedBy(workspaceId: string) {
  const member = mockMember(workspaceId);
  return member ? { id: member.userId, name: member.userName } : null;
}

export const nowIso = () => new Date(now()).toISOString();

let counter = 0;

export function newId(prefix: string) {
  counter += 1;
  return `${prefix}-${String(counter).padStart(4, "0")}-7a00-8b00-0c0d0e0f1a2b`;
}
// Mock only: J12's schedules and rules per workspace and variant, the fixture until a write, with one idempotency store for both.
