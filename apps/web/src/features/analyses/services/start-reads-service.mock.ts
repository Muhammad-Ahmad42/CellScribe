import { problemFixtures } from "@/lib/mock";
import { scenarioFor } from "@/lib/mock/controls";
import { CAPABILITY_GRANTS } from "@/lib/session/mocks/capability-grants";
import { mockMember } from "@/lib/session/mocks/mock-member";
import { ROLE_DISPLAY } from "@/lib/session/mocks/role-presets";

import { readNorth } from "../mocks/analyses-mock-reads";
import { analysesVariant, SOURCE } from "../mocks/analyses-mock-variant";
import {
  groupsFixtures,
  kpisFixtures,
  loadDaysFixtures,
} from "../mocks/start-reads.fixtures";
import type { LoadDayPage } from "../schemas/start-reads-schema";
import type { CatalogueService, LoadDaysService } from "./start-reads-service";

const ACTIONS = [
  ["start", "analyses.run"],
  ["upload", "files.upload"],
] as const;

function withheld(capability: (typeof ACTIONS)[number][1]) {
  const roles = CAPABILITY_GRANTS[capability].roles.map(
    (code) => ROLE_DISPLAY[code],
  );
  return { reason: `Needs the ${roles.join(" or ")} role.`, roles };
}

function allowedFor(workspaceId: string, page: LoadDayPage): LoadDayPage {
  const member = mockMember(workspaceId);
  const allowed = ACTIONS.filter(([, need]) => member?.can(need));
  const refused = ACTIONS.filter(([, need]) => !member?.can(need));
  return {
    ...page,
    allowed_actions: allowed.map(([action]) => action),
    withheld_actions: refused.map(([action, need]) => {
      const { reason, roles } = withheld(need);
      return {
        action,
        code: "missing_capability",
        reason,
        required_roles: roles,
      };
    }),
  };
}

function groups() {
  if (scenarioFor(SOURCE) === "partial") {
    throw structuredClone(problemFixtures.unavailable);
  }
  const chosen = analysesVariant() === "noGroups" ? "none" : "list";
  return structuredClone(groupsFixtures[chosen]);
}

export const loadDaysService: LoadDaysService = {
  listLoadDays: (workspaceId) =>
    readNorth(
      workspaceId,
      () => allowedFor(workspaceId, structuredClone(loadDaysFixtures.recent)),
      { empty: allowedFor(workspaceId, loadDaysFixtures.none) },
    ),
};

export const catalogueService: CatalogueService = {
  listGroups: (workspaceId) => readNorth(workspaceId, groups),
  listKpis: (workspaceId) =>
    readNorth(workspaceId, () => structuredClone(kpisFixtures.catalogue)),
};
// The mock E2 reads: North's loaded days with what the role may start, its groups (failing alone when partial) and its KPIs.
