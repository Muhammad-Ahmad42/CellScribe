import { runMock } from "@/lib/mock";
import { getMockControls, variantFor } from "@/lib/mock/controls";

import { rolesFixtures } from "../mocks/roles.fixtures";
import { renamedRoles, ROLES_RENAMED } from "../mocks/roles-variants";
import type { RoleTable } from "../schemas/roles-schema";
import type { RolesService } from "./roles-service";

const SOURCE = "admin";

function mockTable(): RoleTable {
  const { release } = getMockControls();
  const table = structuredClone(
    release === "mvp" ? rolesFixtures.mvp : rolesFixtures.v1,
  );
  return variantFor(SOURCE) === ROLES_RENAMED ? renamedRoles(table) : table;
}

export const rolesService: RolesService = {
  getTable: () => runMock(SOURCE, mockTable),
};
// The mock roles service: the table for the toolbar's release, V1 rows only when V1 is on, under the admin scenario.
