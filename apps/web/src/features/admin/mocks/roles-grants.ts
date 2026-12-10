import type { components } from "@cellscribe/contracts";

import type {
  AccessCell,
  PermissionRow,
  RoleSummary,
} from "../schemas/roles-schema";

type Capability = components["schemas"]["Capability"];

export const ROLE_KEYS = [
  "org_admin",
  "workspace_admin",
  "manager",
  "reviewer",
  "engineer",
  "field_engineer",
  "care_agent",
  "viewer",
] as const;

export type RoleKey = (typeof ROLE_KEYS)[number];

export const READERS: readonly RoleKey[] = [
  "workspace_admin",
  "manager",
  "reviewer",
  "engineer",
  "viewer",
];

export type Grant = {
  allowed?: readonly RoleKey[];
  limited?: Partial<Record<RoleKey, string>>;
  note?: Partial<Record<RoleKey, string>>;
};

export const ORGANISATION_NOTE =
  "Organisation admins need a workspace role for this";

export const rolesList: RoleSummary[] = [
  {
    key: "org_admin",
    label: "Organisation admin",
    scope: "organisation",
    can: "Manage workspaces, users, single sign-on, billing and licence",
    cannot: "Approve replies, unless also a manager",
  },
  {
    key: "workspace_admin",
    label: "Workspace admin",
    scope: "workspace",
    can:
      "Set up data sources, recipient lists, thresholds and the action library",
    cannot: "Approve their own changes to recipient lists",
  },
  {
    key: "manager",
    label: "Manager",
    scope: "workspace",
    can: "Approve external replies and compliance packs; see everything in the workspace",
    cannot: "Change data sources",
  },
  {
    key: "reviewer",
    label: "Reviewer",
    scope: "workspace",
    can: "Approve, edit or reject notes, P1 tickets and change drafts",
    cannot: "Manage users",
  },
  {
    key: "engineer",
    label: "Engineer",
    scope: "workspace",
    can: "Triage the worklist, edit notes, run analyses, ask questions",
    cannot: "Release anything that leaves the company",
  },
  {
    key: "field_engineer",
    label: "Field engineer",
    scope: "workspace",
    can: "Run field sessions; see assigned cells and visits",
    cannot: "Use the web admin area",
  },
  {
    key: "care_agent",
    label: "Care agent",
    scope: "workspace",
    can: "See and answer assigned complaints",
    cannot: "See the full KPI store",
  },
  {
    key: "viewer",
    label: "Viewer",
    scope: "workspace",
    can: "Read everything in the workspace",
    cannot: "Change anything",
  },
];

function cellOf(key: RoleKey, grant: Grant, inOrganisation: boolean) {
  const limit = grant.limited?.[key];
  const note = grant.note?.[key];
  if (grant.allowed?.includes(key)) {
    return { access: "allowed", limit_label: null } satisfies AccessCell;
  }
  if (limit)
    return { access: "limited", limit_label: limit } satisfies AccessCell;
  const fallback =
    key === "org_admin" && !inOrganisation ? ORGANISATION_NOTE : null;
  return { access: "none", limit_label: note ?? fallback } satisfies AccessCell;
}

export function rowOf(
  capability: Capability,
  label: string,
  grant: Grant,
  inOrganisation = false,
): PermissionRow {
  return {
    capability,
    label,
    cells: ROLE_KEYS.map((key) => cellOf(key, grant, inOrganisation)),
  };
}
// J4's fixture helpers: the eight roles as the API names them, and a row builder that makes one cell per role in their order.
