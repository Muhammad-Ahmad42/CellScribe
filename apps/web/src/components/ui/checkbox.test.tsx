import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Checkbox } from "./checkbox";

describe("Checkbox (Inputs board)", () => {
  it("toggles from its label and is tinted with the accent", async () => {
    render(<Checkbox label="Critical" />);
    const box = screen.getByRole("checkbox", { name: "Critical" });
    expect(box.className).toContain("accent-primary");
    await userEvent.click(screen.getByText("Critical"));
    expect(box).toBeChecked();
  });

  it("can be disabled", () => {
    render(<Checkbox label="Minor" disabled />);
    expect(screen.getByRole("checkbox")).toBeDisabled();
  });

  it("keeps a pointer-sized target", () => {
    render(<Checkbox label="Major" />);
    const root = screen.getByText("Major").closest("label")!;
    expect(root.className).toContain("min-h-target-pointer");
    expect(root.className).not.toContain("min-h-icon-xl");
  });
});
// Unit tests of the checkbox: its roles, states and events.
