import { problemFixtures } from "@/lib/mock";
import { CAPABILITY_GRANTS } from "@/lib/session/mocks/capability-grants";
import { mockMember } from "@/lib/session/mocks/mock-member";
import { ROLE_DISPLAY } from "@/lib/session/mocks/role-presets";

import type { LoadHealth, LoadCellPage } from "../schemas/load-health-schema";
import { failNotFound } from "./analyses-mock-reads";
import { analysesVariant, pickFixture } from "./analyses-mock-variant";
import { cellsFrom, loadCellsFixtures } from "./load-cells.fixtures";
import {
  FAILED_LOAD_ID,
  KNOWN_LOAD_IDS,
  loadHealthFixtures,
} from "./load-health.fixtures";
import { rejectsFrom } from "./load-rejects.fixtures";
import type { AnalysesVariant } from "./variants";

const ACTIONS = [
  ["start", "analyses.run"],
  ["replace", "files.upload"],
] as const;

const BY_VARIANT: Partial<Record<AnalysesVariant, LoadHealth>> = {
  checking: loadHealthFixtures.checking,
  loadFailed: loadHealthFixtures.failed,
  failed: loadHealthFixtures.failedRun,
  running: loadHealthFixtures.running,
  superseded: loadHealthFixtures.superseded,
  belowThreshold: loadHealthFixtures.belowThreshold,
  notAnalysed: loadHealthFixtures.notAnalysed,
  lateFiles: loadHealthFixtures.lateFiles,
};

function roles(capability: (typeof ACTIONS)[number][1]) {
  return CAPABILITY_GRANTS[capability].roles.map((code) => ROLE_DISPLAY[code]);
}

export function withRoleActions(
  workspaceId: string,
  load: LoadHealth,
): LoadHealth {
  const member = mockMember(workspaceId);
  const refused = ACTIONS.filter(([, need]) => !member?.can(need));
  const kept = (action: string) => !refused.some(([name]) => name === action);
  return {
    ...load,
    allowed_actions: load.allowed_actions.filter(kept),
    withheld_actions: refused.map(([action, need]) => ({
      action,
      code: "missing_capability",
      reason: `Needs the ${roles(need).join(" or ")} role.`,
      required_roles: roles(need),
    })),
  };
}

export function ensureLoad(loadId: string): void {
  if (!KNOWN_LOAD_IDS.includes(loadId) || analysesVariant() === "notFound") {
    failNotFound();
  }
}

export function loadFor(loadId: string): LoadHealth {
  ensureLoad(loadId);
  if (loadId === FAILED_LOAD_ID) {
    return structuredClone(loadHealthFixtures.failed);
  }
  return pickFixture(BY_VARIANT, loadHealthFixtures.day17Nov);
}

export function cellsFor(
  loadId: string,
  paging: { offset: number; limit: number; find: string },
): LoadCellPage {
  ensureLoad(loadId);
  const variant = analysesVariant();
  if (variant === "cellsFail")
    throw structuredClone(problemFixtures.unavailable);
  const none = variant === "cellsNone" || loadId === FAILED_LOAD_ID;
  if (none) return structuredClone(loadCellsFixtures.none);
  return cellsFrom(paging.offset, paging.limit, paging.find);
}

export function rejectsFor(loadId: string, offset: number, limit: number) {
  ensureLoad(loadId);
  return rejectsFrom(offset, limit);
}
// Mock only: E4's three reads over the fixtures, the load by variant and role, its cells with the search and its rejected rows by offset.
