import type { RoleTable } from "../schemas/roles-schema";

export const ROLES_RENAMED = "rolesRenamed";

export const ROLES_VARIANTS: readonly string[] = [ROLES_RENAMED];

export function renamedRoles(table: RoleTable): RoleTable {
  const roles = table.roles.map((role) =>
    role.key === "manager" ? { ...role, label: "Network manager" } : role,
  );
  const auditor = {
    key: "auditor",
    label: "Auditor",
    scope: "workspace" as const,
    can: "Read the audit trail",
    cannot: "Read workspace data",
  };
  return {
    ...table,
    roles: [...roles, auditor],
    groups: table.groups.map((group) => ({
      ...group,
      rows: group.rows.map((row) => ({
        ...row,
        cells: [...row.cells, { access: "none" as const, limit_label: null }],
      })),
    })),
  };
}
// J4's switcher variants (J4 §13, AC 3): a table whose Manager is renamed and which adds a ninth role, shown as the API names them.
