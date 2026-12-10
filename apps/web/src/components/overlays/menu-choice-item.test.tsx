import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { Button } from "@/components/ui/button";

import { Menu } from "./menu";
import { MenuChoiceItem } from "./menu-choice-item";
import { renderOverlay } from "./overlay-test-kit";

const OPTIONS = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

function ThemeChoice({ inline }: { inline?: boolean }) {
  const [theme, setTheme] = useState("light");
  const item = (
    <MenuChoiceItem
      label="Theme"
      options={OPTIONS}
      value={theme}
      onValueChange={setTheme}
    />
  );
  return inline ? (
    <Menu inline label="Account">
      {item}
    </Menu>
  ) : (
    <Menu trigger={<Button>Your account</Button>} label="Account" defaultOpen>
      {item}
    </Menu>
  );
}

describe("MenuChoiceItem (Glass board user menu)", () => {
  it("is a group of menuitemradio items named by its label", async () => {
    renderOverlay(<ThemeChoice />);
    const group = await screen.findByRole("group", { name: "Theme" });
    const light = screen.getByRole("menuitemradio", { name: "Light" });
    expect(group).toContainElement(light);
    expect(light).toHaveAttribute("aria-checked", "true");
    expect(light.className).toContain("bg-surface-1");
  });

  it("chooses at once and keeps the menu open", async () => {
    const user = userEvent.setup();
    renderOverlay(<ThemeChoice />);
    await user.click(
      await screen.findByRole("menuitemradio", { name: "Dark" }),
    );
    expect(screen.getByRole("menuitemradio", { name: "Dark" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("chooses in place inside an inline menu", async () => {
    const user = userEvent.setup();
    renderOverlay(<ThemeChoice inline />);
    const dark = screen.getByRole("menuitemradio", { name: "Dark" });
    expect(dark).toHaveAttribute("aria-checked", "false");
    await user.click(dark);
    expect(dark).toHaveAttribute("aria-checked", "true");
  });
});
// Tests the Menu choice item: its group and radio roles, choosing in a live menu, and choosing in place.
