import type { Capability } from "@/config/capabilities";
import { getMockControls, variantFor } from "@/lib/mock/controls";
import { CAPABILITY_GRANTS } from "@/lib/session/mocks/capability-grants";
import {
  capabilitiesOf,
  ROLE_DISPLAY,
  rolePreset,
} from "@/lib/session/mocks/role-presets";

import { MANAGER_SOURCE } from "./manager-overview-subscribe";

export const MAY_REASSIGN = "workloadManagerReassigns";

export function mayTriage(): boolean {
  if (variantFor(MANAGER_SOURCE) === MAY_REASSIGN) return true;
  const { rolePreset: name, release } = getMockControls();
  const { role } = rolePreset(name);
  const held: Capability[] = role
    ? capabilitiesOf(role, release, "workspace")
    : [];
  return held.includes("issues.triage");
}

export function withheldFor(action: string) {
  const roles = CAPABILITY_GRANTS["issues.triage"].roles.map(
    (code) => ROLE_DISPLAY[code],
  );
  return {
    action,
    code: "missing_capability" as const,
    reason: `Needs the ${roles.join(" or ")} role.`,
    required_roles: roles,
  };
}
// Mock only: whether the toolbar's role holds issues.triage, and the withheld action the API would give a role that does not.
