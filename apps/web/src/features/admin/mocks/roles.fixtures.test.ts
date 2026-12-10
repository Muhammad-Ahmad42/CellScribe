import { capabilityValues } from "@cellscribe/contracts";
import { describe, expect, it } from "vitest";

import { setMockControls } from "@/lib/mock/controls";

import { roleTableSchema } from "../schemas/roles-schema";
import { rolesService } from "../services/roles-service.mock";
import { rolesFixtures } from "./roles.fixtures";
import { setRolesControls } from "./roles-test-kit";

const ORGANISATION = "019a6e80-1b7c-7f39-a2d4-5e8c1f6b3a92";
const known: ReadonlySet<string> = new Set(capabilityValues);

describe("J4 fixtures and mock service", () => {
  it("J4 fixtures use only registry capabilities", () => {
    for (const table of [rolesFixtures.mvp, rolesFixtures.v1]) {
      expect(roleTableSchema.safeParse(table).success).toBe(true);
      for (const row of table.groups.flatMap((group) => group.rows)) {
        expect(known.has(row.capability), row.capability).toBe(true);
        expect(row.cells).toHaveLength(table.roles.length);
      }
    }
  });

  it("J4 mock drops V1 rows when the release is MVP", async () => {
    setRolesControls({ release: "mvp" });
    const mvp = await rolesService.getTable(ORGANISATION);
    expect(mvp.integration_keys).toBeNull();
    setMockControls({ release: "v1" });
    const v1 = await rolesService.getTable(ORGANISATION);
    const count = (t: typeof mvp) => t.groups.flatMap((g) => g.rows).length;
    expect(count(v1)).toBeGreaterThan(count(mvp));
    expect(v1.integration_keys?.label).toBe("Integration keys");
  });
});
// Unit tests of J4's fixtures (J4 §13, AC 8): every capability is in the generated enum, and the mock follows the release.
