import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Button } from "@/components/ui/button";

import { DrawerPanel } from "./drawer-panel";

describe("DrawerPanel (Dialogs board)", () => {
  it("draws a named glass drawer outside Radix when detached", () => {
    render(
      <DrawerPanel
        detached
        title="NR_0412_2"
        description="PSCell change success · 17 Nov"
        closeLabel="Close the preview"
        footer={<Button size="sm">Assign</Button>}
      >
        <p>51.5%</p>
      </DrawerPanel>,
    );
    const drawer = screen.getByRole("dialog", { name: "NR_0412_2" });
    expect(drawer).toHaveAccessibleDescription(
      "PSCell change success · 17 Nov",
    );
    expect(drawer.className).toContain("glass");
    expect(drawer.className).toContain("rounded-s-lg");
    expect(drawer.className).toContain("gap-card-loose");
    expect(
      screen.getByRole("button", { name: "Close the preview" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Assign" })).toBeInTheDocument();
  });

  it("uses the card heading for its title by default", () => {
    render(
      <DrawerPanel detached title="NR_0412_2" closeLabel="Close">
        <p>Body</p>
      </DrawerPanel>,
    );
    const title = screen.getByRole("heading", { name: "NR_0412_2" });
    expect(title.className).toContain("text-card-heading");
  });
});
// Unit tests of the DrawerPanel: the detached drawer's name, description, look, foot and heading size.
