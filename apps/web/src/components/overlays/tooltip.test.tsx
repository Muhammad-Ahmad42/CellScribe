import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Direction } from "radix-ui";
import { describe, expect, it } from "vitest";

import { IconButton } from "@/components/ui/icon-button";
import { houseGlyph, squareCheckGlyph } from "@/components/ui/icons";

import { renderOverlay } from "./overlay-test-kit";
import { Tooltip } from "./tooltip";
import { TooltipProvider } from "./tooltip-provider";

describe("Tooltip (Navigation board)", () => {
  it("names its trigger on keyboard focus in the inverse look", async () => {
    const user = userEvent.setup();
    renderOverlay(
      <Tooltip content="Approvals · 3" side="end">
        <IconButton icon={squareCheckGlyph} label="Approvals" />
      </Tooltip>,
    );
    await user.tab();
    const tip = await screen.findByRole("tooltip");
    expect(tip).toHaveTextContent("Approvals · 3");
    const bubble = screen
      .getAllByText("Approvals · 3")
      .find((node) => node.className.includes("bg-inverse"));
    expect(bubble?.className).toContain("text-on-inverse");
    expect(bubble?.className).toContain("rounded-tooltip");
  });

  it("puts the end side on the left when the page reads right to left", async () => {
    const user = userEvent.setup();
    renderOverlay(
      <Direction.Provider dir="rtl">
        <Tooltip content="Approvals · 3" side="end">
          <IconButton icon={squareCheckGlyph} label="Approvals" />
        </Tooltip>
      </Direction.Provider>,
    );
    await user.tab();
    await screen.findByRole("tooltip");
    const bubble = screen
      .getAllByText("Approvals · 3")
      .find((node) => node.className.includes("bg-inverse"));
    expect(bubble).toHaveAttribute("data-side", "left");
  });

  it("hides on Escape", async () => {
    const user = userEvent.setup();
    renderOverlay(
      <Tooltip content="Approvals · 3">
        <IconButton icon={squareCheckGlyph} label="Approvals" />
      </Tooltip>,
    );
    await user.tab();
    await screen.findByRole("tooltip");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("tooltip")).toBeNull());
  });

  it("shares the one provider the app mounts, moving from icon to icon (B43)", async () => {
    const user = userEvent.setup();
    renderOverlay(
      <TooltipProvider>
        <Tooltip content="Home" side="end">
          <IconButton icon={houseGlyph} label="Home" />
        </Tooltip>
        <Tooltip content="Approvals · 3" side="end">
          <IconButton icon={squareCheckGlyph} label="Approvals" />
        </Tooltip>
      </TooltipProvider>,
    );
    await user.tab();
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Home");
    await user.tab();
    await waitFor(() =>
      expect(screen.getByRole("tooltip")).toHaveTextContent("Approvals · 3"),
    );
  });
});
// Unit tests of the Tooltip: shown on focus with its words, the inverse look, its logical side, Escape, and the shared provider.
