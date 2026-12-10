import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Switch } from "./switch";

describe("Switch (Inputs board)", () => {
  it("is a switch that flips with click and space", async () => {
    render(<Switch aria-label="Alerts" />);
    const control = screen.getByRole("switch", { name: "Alerts" });
    expect(control).toHaveAttribute("aria-checked", "false");
    await userEvent.click(control);
    expect(control).toHaveAttribute("aria-checked", "true");
    await userEvent.keyboard(" ");
    expect(control).toHaveAttribute("aria-checked", "false");
  });

  it("does not flip when disabled", async () => {
    render(<Switch aria-label="Alerts" disabled />);
    await userEvent.click(screen.getByRole("switch"));
    expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "false");
  });
});
// Unit tests of the switch: its roles, states and events.
