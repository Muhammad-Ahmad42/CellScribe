import {
  CAPABILITIES,
  type Capability,
  isOrganisationCapability,
} from "@/config/capabilities";
import { isInRelease, type Release } from "@/config/flags";

import {
  CAPABILITY_GRANTS,
  EARLY_RELEASED,
  type RoleCode,
} from "./capability-grants";

export const ROLE_PRESET_NAMES = [
  "org_admin",
  "org_admin_no_membership",
  "workspace_admin",
  "manager",
  "reviewer",
  "engineer",
  "field_engineer",
  "care_agent",
  "viewer",
] as const;

export type RolePresetName = (typeof ROLE_PRESET_NAMES)[number];

export interface RolePreset {
  role: RoleCode | null;
  organisationAdmin: boolean;
  onlyMembership: boolean;
}

const member = (role: RoleCode): RolePreset => ({
  role,
  organisationAdmin: false,
  onlyMembership: false,
});

export const ROLE_PRESETS: Readonly<Record<RolePresetName, RolePreset>> = {
  org_admin: { role: "WA", organisationAdmin: true, onlyMembership: true },
  org_admin_no_membership: {
    role: null,
    organisationAdmin: true,
    onlyMembership: true,
  },
  workspace_admin: member("WA"),
  manager: member("MG"),
  reviewer: member("RV"),
  engineer: member("EN"),
  field_engineer: member("FE"),
  care_agent: member("CA"),
  viewer: member("VW"),
};

export const ROLE_DISPLAY: Readonly<Record<RoleCode, string>> = {
  OA: "Organisation admin",
  WA: "Workspace admin",
  MG: "Manager",
  RV: "Reviewer",
  EN: "Engineer",
  FE: "Field engineer",
  CA: "Care agent",
  VW: "Viewer",
};

export function rolePreset(name: string): RolePreset {
  const known = ROLE_PRESET_NAMES.find((preset) => preset === name);
  return ROLE_PRESETS[known ?? "manager"];
}

export function capabilitiesOf(
  role: RoleCode,
  release: Release,
  level: "organisation" | "workspace",
): Capability[] {
  return CAPABILITIES.filter((capability) => {
    if (isOrganisationCapability(capability) !== (level === "organisation")) {
      return false;
    }
    const grant = CAPABILITY_GRANTS[capability];
    return (
      grant.roles.includes(role) &&
      (EARLY_RELEASED.has(capability) || isInRelease(grant.release, release))
    );
  });
}
// Mock only: the toolbar's role presets, each a membership role with its display text, and the capability set it holds.
