import type { RoleTable } from "../schemas/roles-schema";

export interface RolesService {
  getTable(organisationId: string): Promise<RoleTable>;
}
// The roles service (J4 §6): the organisation's role table, read once per visit.
