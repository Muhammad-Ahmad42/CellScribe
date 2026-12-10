import type { components } from "@cellscribe/contracts";
import { beforeEach, describe, expect, expectTypeOf, it } from "vitest";

import { clearReportedErrors, reportedErrors } from "@/lib/errors";
import type { z } from "@/lib/zod";

import { meFixtures } from "../mocks/me.fixtures";
import {
  meOrganisationSchema,
  meSchema,
  meUserSchema,
  meWorkspaceSchema,
} from "./me-schema";

type Schemas = components["schemas"];

const north = meFixtures.twoWorkspaces.workspaces[0];

const reportsNaming = (name: string) =>
  reportedErrors().filter(({ title }) => title.endsWith(`: ${name}`));

beforeEach(() => clearReportedErrors());

describe("the /v1/me schema (ADR 0009, 06 Q15)", () => {
  it("infers exactly the generated types, both ways", () => {
    expectTypeOf<z.infer<typeof meSchema>>().toEqualTypeOf<Schemas["Me"]>();
    expectTypeOf<Schemas["Me"]>().toEqualTypeOf<z.infer<typeof meSchema>>();
    expectTypeOf<z.infer<typeof meUserSchema>>().toEqualTypeOf<
      Schemas["MeUser"]
    >();
    expectTypeOf<z.infer<typeof meOrganisationSchema>>().toEqualTypeOf<
      Schemas["MeOrganisation"]
    >();
    expectTypeOf<z.infer<typeof meWorkspaceSchema>>().toEqualTypeOf<
      Schemas["MeWorkspace"]
    >();
  });

  it("parses every meFixtures entry", () => {
    for (const [name, me] of Object.entries(meFixtures)) {
      const parsed = meSchema.safeParse(me);
      expect(parsed.success, name).toBe(true);
    }
  });

  it("drops a flag the web does not know, reports it once, and keeps the parse", () => {
    const flags = { ...north?.flags, dark_mode: true };
    const first = meWorkspaceSchema.safeParse({ ...north, flags });
    meWorkspaceSchema.safeParse({ ...north, flags });
    expect(first.success && first.data.flags).toEqual(north?.flags);
    expect(reportsNaming("dark_mode")).toHaveLength(1);
  });

  it("drops a capability the web does not know, reports it once, and keeps the parse", () => {
    const unknown = { ...north, capabilities: ["approvals.read", "all.do"] };
    const first = meWorkspaceSchema.safeParse(unknown);
    meSchema.safeParse({
      ...meFixtures.twoWorkspaces,
      workspaces: [unknown],
    });
    expect(first.success && first.data.capabilities).toEqual([
      "approvals.read",
    ]);
    expect(reportsNaming("all.do")).toHaveLength(1);
  });

  it("refuses a capability named twice", () => {
    const twice = {
      ...north,
      capabilities: ["approvals.read", "approvals.read"],
    };
    expect(meWorkspaceSchema.safeParse(twice).success).toBe(false);
  });

  it("refuses a start route that leaves the origin", () => {
    const routes = [
      "//evil.example",
      "/\\evil.example",
      "/\t/evil.example",
      "https://evil.example",
      "",
    ];
    for (const start_route of routes) {
      expect(
        meWorkspaceSchema.safeParse({ ...north, start_route }).success,
        start_route,
      ).toBe(false);
    }
    for (const start_route of ["/", "/w/abc"]) {
      expect(
        meWorkspaceSchema.safeParse({ ...north, start_route }).success,
      ).toBe(true);
    }
  });

  it("refuses an organisation flag that is not on or off", () => {
    const organisation = meFixtures.orgAdmin.organisations[0];
    const flags = { ...organisation?.flags, single_sign_on: "yes" };
    expect(meOrganisationSchema.safeParse(organisation).success).toBe(true);
    expect(
      meOrganisationSchema.safeParse({ ...organisation, flags }).success,
    ).toBe(false);
  });

  it("refuses a missing user name and a malformed ID", () => {
    const user = meFixtures.twoWorkspaces.user;
    expect(meUserSchema.safeParse({ ...user, display_name: "" }).success).toBe(
      false,
    );
    expect(meUserSchema.safeParse({ ...user, id: "42" }).success).toBe(false);
  });
});
// Contract-shape test of /v1/me: the schema equals the generated type, fixtures parse, unknown names drop, bad shapes refused.
