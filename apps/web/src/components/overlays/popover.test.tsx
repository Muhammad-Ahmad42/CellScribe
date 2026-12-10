import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Button } from "@/components/ui/button";

import { renderOverlay } from "./overlay-test-kit";
import { Popover } from "./popover";

describe("Popover (Navigation board)", () => {
  it("opens a named glass panel in the menu's look", async () => {
    const user = userEvent.setup();
    renderOverlay(
      <Popover trigger={<Button>Help</Button>} label="Help and support" wide>
        <p>Read the guide</p>
      </Popover>,
    );
    await user.click(screen.getByRole("button", { name: "Help" }));
    const panel = await screen.findByRole("dialog", {
      name: "Help and support",
    });
    expect(panel.className).toContain("glass");
    expect(panel.className).toContain("rounded-md");
    expect(panel.className).toContain("w-menu-wide");
    expect(panel).toHaveAttribute("data-glass-overlay", "menu");
    expect(screen.getByText("Read the guide")).toBeInTheDocument();
  });

  it("closes on Escape and returns focus to its trigger", async () => {
    const user = userEvent.setup();
    renderOverlay(
      <Popover trigger={<Button>Help</Button>} label="Help and support">
        <button type="button">Contact support</button>
      </Popover>,
    );
    const trigger = screen.getByRole("button", { name: "Help" });
    await user.click(trigger);
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(trigger).toHaveFocus();
  });
});
// Unit tests of the Popover: its name and glass look, and closing with focus return.
