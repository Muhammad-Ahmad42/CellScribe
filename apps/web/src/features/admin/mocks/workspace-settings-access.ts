import type { Capability } from "@/config/capabilities";
import { CAPABILITY_GRANTS } from "@/lib/session/mocks/capability-grants";
import { mockMember } from "@/lib/session/mocks/mock-member";
import { ROLE_DISPLAY } from "@/lib/session/mocks/role-presets";

import type {
  WithheldAction,
  WorkspaceSettingsAction,
} from "../schemas/workspace-settings-schema";

const ACTIONS: readonly [WorkspaceSettingsAction, Capability, string][] = [
  [
    "edit_details",
    "settings.manage",
    "Only workspace admins change the workspace's details.",
  ],
  ["edit_time_zone", "workspaces.manage", "Set by your organisation admin."],
  [
    "edit_limits",
    "settings.manage",
    "Only workspace admins change the data health limits.",
  ],
];

const KPI_REASON = "Only workspace admins change KPI limits.";

function withheld(
  action: string,
  need: Capability,
  reason: string,
): WithheldAction {
  const roles = CAPABILITY_GRANTS[need].roles.map((code) => ROLE_DISPLAY[code]);
  return { action, code: "missing_capability", reason, required_roles: roles };
}

export function settingsAccess(workspaceId: string) {
  const member = mockMember(workspaceId);
  const can = (need: Capability) => member?.can(need) ?? false;
  return {
    allowed_actions: ACTIONS.filter(([, need]) => can(need)).map(
      ([action]) => action,
    ),
    withheld_actions: ACTIONS.filter(([, need]) => !can(need)).map(
      ([action, need, reason]) => withheld(action, need, reason),
    ),
  };
}

export function kpiAccess(workspaceId: string): WithheldAction[] {
  const member = mockMember(workspaceId);
  if (member?.can("kpis.manage")) return [];
  return [withheld("edit", "kpis.manage", KPI_REASON)];
}

export function refusedField(
  workspaceId: string,
  fields: readonly string[],
): string | null {
  const { allowed_actions: allowed } = settingsAccess(workspaceId);
  const actionOf = (field: string): WorkspaceSettingsAction =>
    field === "time_zone"
      ? "edit_time_zone"
      : field.startsWith("data_") || field.startsWith("stale_")
        ? "edit_limits"
        : "edit_details";
  return fields.find((field) => !allowed.includes(actionOf(field))) ?? null;
}
// Mock only: what the signed-in person may change in J6 as the API would report it (P72): each action allowed or withheld with roles.
