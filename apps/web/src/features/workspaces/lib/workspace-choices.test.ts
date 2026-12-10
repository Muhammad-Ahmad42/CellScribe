import { describe, expect, it } from "vitest";

import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH, SOUTH } from "@/lib/session/mocks/mock-directory";

import { choicesOf, foldText, matchesName, plural } from "./workspace-choices";

const me = meFixtures.twoWorkspaces;

describe("O1 · workspace choices", () => {
  it("O1 keeps the order returned and shows the role as given", () => {
    const odd = {
      ...me,
      workspaces: [{ ...me.workspaces[1]!, role: "Night shift lead" }],
    };
    expect(choicesOf(odd, null)).toEqual([
      expect.objectContaining({
        name: "South region",
        role: "Night shift lead",
      }),
    ]);
    expect(choicesOf(me, SOUTH.id).map((each) => each.current)).toEqual([
      false,
      true,
    ]);
  });

  it("O1 never leaves for a start route outside the app", () => {
    const outside = {
      ...me,
      workspaces: [{ ...me.workspaces[0]!, start_route: "//evil.example" }],
    };
    expect(choicesOf(outside, null)[0]?.startRoute).toBe(`/w/${NORTH.id}`);
  });

  it("O1 matches names without case or accents", () => {
    expect(foldText("Médina")).toBe("medina");
    const option = { value: "1", label: "Médina east" };
    expect(matchesName(option, " MEDINA ")).toBe(true);
    expect(matchesName(option, "zz")).toBe(false);
  });

  it("O1 counts the shown workspaces in the right form", () => {
    const forms = {
      one: "{count} workspace shown",
      other: "{count} workspaces shown",
    };
    expect(plural(forms, 1)).toBe("1 workspace shown");
    expect(plural(forms, 3)).toBe("3 workspaces shown");
  });
});
// Tests O1's choices: order, role text and the current one, the safe start route, accent-free matching and the count's form.
