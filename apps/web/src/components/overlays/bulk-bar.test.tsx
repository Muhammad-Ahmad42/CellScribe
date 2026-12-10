import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Button } from "@/components/ui/button";

import { BulkBar } from "./bulk-bar";
import { inverseActionStyles } from "./inverse-action";
import { renderOverlay } from "./overlay-test-kit";

describe("BulkBar (Tables board)", () => {
  it("D2: is a named toolbar with the count, its actions and Clear the selection", async () => {
    const user = userEvent.setup();
    const onClear = vi.fn();
    renderOverlay(
      <BulkBar
        label="Bulk actions"
        count="2 selected"
        clearLabel="Clear the selection"
        onClear={onClear}
      >
        <Button kind="tertiary" size="sm" className={inverseActionStyles()}>
          Assign
        </Button>
      </BulkBar>,
    );
    const bar = screen.getByRole("toolbar", { name: "Bulk actions" });
    expect(bar.className).toContain("bg-inverse");
    expect(bar.className).toContain("h-bar");
    expect(screen.getByText("2 selected").className).toContain("tabular-nums");
    expect(screen.getByRole("button", { name: "Assign" }).className).toContain(
      "hover:bg-bar-action-hover",
    );
    const clear = screen.getByRole("button", { name: "Clear the selection" });
    expect(clear.className).toContain("text-on-inverse");
    await user.click(clear);
    expect(onClear).toHaveBeenCalledOnce();
  });
});
// Unit tests of the BulkBar: its toolbar role and name, the count, the inverse actions and clearing.
