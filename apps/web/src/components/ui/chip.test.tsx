import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Chip } from "./chip";

describe("Chip (Inputs board)", () => {
  it("is a pressed-state toggle", async () => {
    const onToggle = vi.fn();
    render(
      <Chip active onToggle={onToggle}>
        {"Critical"}
      </Chip>,
    );
    const chip = screen.getByRole("button", { name: "Critical" });
    expect(chip).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(chip);
    expect(onToggle).toHaveBeenCalled();
  });

  it("has a labelled remove button when removable", async () => {
    const onRemove = vi.fn();
    render(
      <Chip onRemove={onRemove} removeLabel="Remove Critical">
        {"Critical"}
      </Chip>,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Remove Critical" }),
    );
    expect(onRemove).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Critical" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });
});
// Unit tests of the chip: its roles, states and events.
