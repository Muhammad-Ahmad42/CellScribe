import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { RoleTable } from "../schemas/roles-schema";
import { rolesService } from "../services";

export type RolesStore = ResourceStore<RoleTable>;

export const rolesStoreKey = (organisationId: string) =>
  `roles.table:${organisationId}`;

export function createRolesStore(organisationId: string): RolesStore {
  return createResourceStore<RoleTable>(async () => ({
    data: await rolesService.getTable(organisationId),
  }));
}
// J4's role table in the organisation layout's registry: read once per visit, never refreshed by an event.
