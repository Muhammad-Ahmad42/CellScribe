import type { Capability } from "@/config/capabilities";
import { isNavId, type NavId, navEntry } from "@/config/navigation";
import { CAPABILITY_GRANTS } from "@/lib/session/mocks/capability-grants";
import type { MockMember } from "@/lib/session/mocks/mock-member";
import { ROLE_DISPLAY } from "@/lib/session/mocks/role-presets";

import type { Setup, SetupStep, WithheldAction } from "../schemas/setup-schema";
import { counted } from "./setup.fixtures";

const LINKS: Readonly<Record<string, NavId>> = {
  open_agent_settings: "settings.emailAgent",
  open_data_sources: "settings.dataSources",
  open_schedules: "settings.schedules",
};

function needOf(id: NavId): Capability | null {
  const { capability } = navEntry(id);
  return typeof capability === "string" ? capability : null;
}

function withheld(
  action: string,
  id: NavId,
  member: MockMember,
  reasonOf: (roles: string[]) => string,
): WithheldAction[] {
  const need = needOf(id);
  if (need === null || member.can(need)) return [];
  const roles = CAPABILITY_GRANTS[need].roles.map((code) => ROLE_DISPLAY[code]);
  return [
    {
      action,
      code: "missing_capability",
      reason: reasonOf(roles),
      required_roles: roles,
    },
  ];
}

function stepFor(
  step: SetupStep,
  workspaceId: string,
  member: MockMember,
): SetupStep {
  const { target } = step;
  if (!target || !isNavId(target.nav_id)) return step;
  return {
    ...step,
    target: { ...target, params: { ...target.params, workspaceId } },
    withheld_actions: withheld(
      "open",
      target.nav_id,
      member,
      (roles) =>
        `${roles.map((role) => `${role}s`).join(" or ")} can do this step`,
    ),
  };
}

export function setupFor(
  setup: Setup,
  workspaceId: string,
  member: MockMember,
): Setup {
  const shown = setup.steps.filter(
    ({ key }) => key !== "sites_and_cells" || member.flagOn("sites_and_cells"),
  );
  const steps = shown.map((step) => stepFor(step, workspaceId, member));
  const links = Object.entries(LINKS).flatMap(([action, id]) =>
    withheld(
      action,
      id,
      member,
      (roles) => `Needs the ${roles.join(" or ")} role.`,
    ),
  );
  return { ...setup, ...counted(steps), withheld_actions: links };
}
// Mock only: the setup as one person gets it: the V1 step by its flag, targets in this workspace, and what their role may not open.
