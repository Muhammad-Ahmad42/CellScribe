import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { Button } from "@/components/ui/button";

import { Menu } from "./menu";
import { MenuSwitchItem } from "./menu-switch-item";
import { renderOverlay } from "./overlay-test-kit";

function SolidSurfaces() {
  const [solid, setSolid] = useState(false);
  return (
    <Menu trigger={<Button>Your account</Button>} label="Account" defaultOpen>
      <MenuSwitchItem
        label="Solid surfaces"
        checked={solid}
        onCheckedChange={setSolid}
      />
    </Menu>
  );
}

describe("MenuSwitchItem (O2, P95)", () => {
  it("O2: is a menuitemcheckbox named by its visible label", async () => {
    renderOverlay(<SolidSurfaces />);
    const item = await screen.findByRole("menuitemcheckbox", {
      name: "Solid surfaces",
    });
    expect(item).toHaveAttribute("aria-checked", "false");
    expect(item.querySelector("[aria-hidden='true']")?.className).toContain(
      "w-switch-width",
    );
  });

  it("O2: toggles at once and keeps the menu open", async () => {
    const user = userEvent.setup();
    renderOverlay(<SolidSurfaces />);
    const item = await screen.findByRole("menuitemcheckbox");
    await user.click(item);
    expect(item).toHaveAttribute("aria-checked", "true");
    expect(item).toHaveAttribute("data-state", "checked");
    expect(screen.getByRole("menu")).toBeInTheDocument();
    item.focus();
    await user.keyboard(" ");
    expect(item).toHaveAttribute("aria-checked", "false");
  });

  it("Glass board: toggles in place inside an inline menu", async () => {
    const user = userEvent.setup();
    function InPlace() {
      const [solid, setSolid] = useState(false);
      return (
        <Menu inline label="Account">
          <MenuSwitchItem
            label="Solid surfaces"
            checked={solid}
            onCheckedChange={setSolid}
          />
        </Menu>
      );
    }
    renderOverlay(<InPlace />);
    const item = screen.getByRole("menuitemcheckbox", {
      name: "Solid surfaces",
    });
    expect(item).toHaveAttribute("aria-checked", "false");
    await user.click(item);
    expect(item).toHaveAttribute("aria-checked", "true");
    expect(item).toHaveAttribute("data-state", "checked");
  });
});
// Unit tests of the Menu switch item (P95): its role and name, the Switch's look, toggling without closing, and in place.
