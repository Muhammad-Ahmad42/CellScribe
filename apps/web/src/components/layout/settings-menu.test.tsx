import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { type SettingsMenuGroup, SettingsMenu } from "./settings-menu";

const groups: SettingsMenuGroup[] = [
  {
    id: "workspace",
    title: "Workspace",
    entries: [
      { id: "general", label: "General", href: "#general", current: true },
      { id: "sources", label: "Data sources", href: "#sources" },
    ],
  },
  {
    id: "account",
    title: "Your account",
    entries: [{ id: "profile", label: "Profile", href: "#profile" }],
  },
];

describe("SettingsMenu (P71, C1 §4.4)", () => {
  it("is a 240-wide column named Settings, its groups labelled, the page current", () => {
    render(<SettingsMenu label="Settings" groups={groups} form="column" />);
    const nav = screen.getByRole("navigation", { name: "Settings" });
    expect(nav.className).toContain("w-rail");
    expect(nav).toHaveClass(
      "bg-panel",
      "panel-backdrop",
      "border-border",
      "shadow-(--shadow-panel)",
    );
    expect(
      within(nav).getByRole("group", { name: "Workspace" }),
    ).toBeInTheDocument();
    expect(
      within(nav).getByRole("group", { name: "Your account" }),
    ).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "General" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(nav.querySelector("svg")).toBeNull();
  });

  it("opens in place under a Button naming the page below 1024", async () => {
    const user = userEvent.setup();
    render(
      <SettingsMenu
        label="Settings"
        groups={groups}
        form="disclosure"
        currentLabel="General"
      />,
    );
    const button = screen.getByRole("button", { name: "General" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button.querySelector("svg:last-child")).toHaveAttribute(
      "data-glyph",
      "caret-down",
    );
    expect(button.className).toContain("aria-expanded:[&>svg]:rotate-180");
    expect(screen.queryByRole("navigation")).toBeNull();
    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    const nav = screen.getByRole("navigation", { name: "Settings" });
    expect(button).toHaveAttribute("aria-controls", nav.id);
    expect(within(nav).getAllByRole("link")).toHaveLength(3);
    expect(nav).toHaveClass("bg-panel", "panel-backdrop");
  });
});
// Unit tests of the settings menu: the column with labelled groups and the current page, and the disclosure form below 1024.
