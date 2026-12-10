import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { IconButton } from "@/components/ui/icon-button";
import { menuGlyph } from "@/components/ui/icons";

import { renderOverlay } from "./overlay-test-kit";
import { Sheet } from "./sheet";

describe("Sheet (Navigation and Glass boards)", () => {
  it("C1 tablet: opens from the inline start, 240 wide, with a head row and close button", async () => {
    const user = userEvent.setup();
    renderOverlay(
      <Sheet
        side="start"
        title="Menu"
        closeLabel="Close the menu"
        trigger={<IconButton icon={menuGlyph} label="Open the menu" />}
      >
        <a href="#home">Home</a>
      </Sheet>,
    );
    await user.click(screen.getByRole("button", { name: "Open the menu" }));
    const sheet = await screen.findByRole("dialog", { name: "Menu" });
    expect(sheet.className).toContain("start-0");
    expect(sheet.className).toContain("w-(--container-rail)");
    expect(sheet.className).toContain("rounded-e-lg");
    await user.click(screen.getByRole("button", { name: "Close the menu" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("O1 phone: rises from the foot with its handle and a Mist label", async () => {
    renderOverlay(
      <Sheet defaultOpen title="Switch workspace" heading="label">
        <a href="#north">North region</a>
      </Sheet>,
    );
    const sheet = await screen.findByRole("dialog", {
      name: "Switch workspace",
    });
    expect(sheet.className).toContain("rounded-t-sheet");
    expect(sheet.querySelector("[aria-hidden='true']")?.className).toContain(
      "w-sheet-handle",
    );
    expect(screen.getByText("Switch workspace").className).toContain(
      "text-label",
    );
  });

  it("C1 AC28: marks the page root while a foot sheet is open, and only then", async () => {
    const root = document.documentElement;
    const user = userEvent.setup();
    renderOverlay(
      <Sheet
        title="Menu"
        closeLabel="Close the menu"
        trigger={<IconButton icon={menuGlyph} label="More" />}
      >
        <a href="#home">Home</a>
      </Sheet>,
    );
    expect(root).not.toHaveAttribute("data-foot-sheet");
    await user.click(screen.getByRole("button", { name: "More" }));
    await screen.findByRole("dialog", { name: "Menu" });
    expect(root).toHaveAttribute("data-foot-sheet", "1");
    await user.click(screen.getByRole("button", { name: "Close the menu" }));
    await waitFor(() => expect(root).not.toHaveAttribute("data-foot-sheet"));
  });

  it("C1 AC28: leaves the page root unmarked for a sheet from the inline start", async () => {
    renderOverlay(
      <Sheet defaultOpen side="start" title="Menu">
        <a href="#home">Home</a>
      </Sheet>,
    );
    await screen.findByRole("dialog", { name: "Menu" });
    expect(document.documentElement).not.toHaveAttribute("data-foot-sheet");
  });

  it("C1: shows the wordmark in its head but is named by the label it is given, as a modal", async () => {
    renderOverlay(
      <Sheet defaultOpen side="start" title="CellScribe" label="Menu">
        <a href="#home">Home</a>
      </Sheet>,
    );
    const sheet = await screen.findByRole("dialog", { name: "Menu" });
    expect(sheet).toHaveAttribute("aria-modal", "true");
    expect(sheet).toHaveTextContent("CellScribe");
  });

  it("closes on Escape", async () => {
    const user = userEvent.setup();
    renderOverlay(
      <Sheet defaultOpen title="Menu">
        <a href="#home">Home</a>
      </Sheet>,
    );
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("Glass board: draws the phone sheet open in place, with only its top hairline", () => {
    const { container } = renderOverlay(
      <Sheet inline title="Switch workspace" heading="label">
        <a href="#north">North region</a>
      </Sheet>,
    );
    const sheet = screen.getByRole("dialog", { name: "Switch workspace" });
    expect(container).toContainElement(sheet);
    expect(sheet).not.toHaveAttribute("aria-modal");
    expect(sheet.className).toContain("border-x-0");
    expect(sheet.className).toContain("border-b-0");
  });

  it("C1 tablet: keeps only its inline end hairline", () => {
    renderOverlay(
      <Sheet inline side="start" title="Menu">
        <a href="#home">Home</a>
      </Sheet>,
    );
    const sheet = screen.getByRole("dialog", { name: "Menu" });
    expect(sheet.className).toContain("border-y-0");
    expect(sheet.className).toContain("border-s-0");
  });
});
// Unit tests of the Sheet: the tablet form from the start, the phone form with its handle, closing, edges and drawing in place.
