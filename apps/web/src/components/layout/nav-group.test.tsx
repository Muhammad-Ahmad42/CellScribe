import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { NavGroup } from "./nav-group";
import { NavItem } from "./nav-item";

describe("NavGroup (Navigation board, C1 settings menu)", () => {
  it("names its items with the group label", () => {
    render(
      <NavGroup label="Workspace">
        <NavItem href="#settings" label="Workspace settings" />
      </NavGroup>,
    );
    const group = screen.getByRole("group", { name: "Workspace" });
    expect(group).toContainElement(
      screen.getByRole("link", { name: "Workspace settings" }),
    );
    expect(screen.getByText("Workspace").className).toContain("text-label");
  });

  it("is a plain stack, not a group, without a label", () => {
    render(
      <NavGroup>
        <NavItem href="#home" label="Home" />
      </NavGroup>,
    );
    expect(screen.queryByRole("group")).toBeNull();
  });
});
// Unit tests of the rail group: a labelled group of areas, or a plain stack without a label.
