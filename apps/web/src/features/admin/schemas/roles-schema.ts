import {
  capabilityValues,
  type components,
  roleAccessValues,
  roleScopeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type RoleTable = components["schemas"]["RoleTable"];
export type RoleSummary = components["schemas"]["RoleSummary"];
export type PermissionGroup = components["schemas"]["PermissionGroup"];
export type PermissionRow = components["schemas"]["PermissionRow"];
export type AccessCell = components["schemas"]["AccessCell"];
export type RoleAccess = components["schemas"]["RoleAccess"];
export type IntegrationKeyLine = components["schemas"]["IntegrationKeyLine"];

const text = () => z.string().check(z.minLength(1));

const roleSchema = z.object({
  key: text(),
  label: text(),
  scope: z.enum(roleScopeValues),
  can: text(),
  cannot: text(),
});

const cellSchema = z.object({
  access: z.enum(roleAccessValues),
  limit_label: z.nullable(text()),
});

const rowSchema = z.object({
  capability: z.enum(capabilityValues),
  label: text(),
  cells: z.array(cellSchema),
});

const groupSchema = z.object({
  label: text(),
  rows: z.array(rowSchema),
});

export const roleTableSchema = z.object({
  roles: z.array(roleSchema),
  groups: z.array(groupSchema),
  integration_keys: z.nullable(
    z.object({ label: text(), can: text(), cannot: text() }),
  ),
});
// The role table of J4 from the contract, and the Zod check the live service parses its answer with.
