import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ChipChoiceGroup } from "./chip-choice-group";

const options = [
  { value: "a", label: "Wrong number" },
  { value: "b", label: "Missing data" },
];

function setup() {
  const onValueChange = vi.fn();
  render(
    <ChipChoiceGroup
      label="Reason"
      options={options}
      value="a"
      onValueChange={onValueChange}
    />,
  );
  return onValueChange;
}

describe("ChipChoiceGroup (P120)", () => {
  it("is a radio group with the chosen chip checked", () => {
    setup();
    expect(screen.getByRole("radiogroup", { name: "Reason" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Wrong number" })).toBeChecked();
    expect(
      screen.getByRole("radio", { name: "Missing data" }),
    ).not.toBeChecked();
  });

  it("raises the choice on click", async () => {
    const onValueChange = setup();
    await userEvent.click(screen.getByRole("radio", { name: "Missing data" }));
    expect(onValueChange).toHaveBeenCalledWith("b");
  });

  it("moves between chips with the arrow keys", async () => {
    setup();
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Missing data" })).toHaveFocus();
  });
});
// Unit tests of the ChipChoiceGroup: its roles, states and events.
