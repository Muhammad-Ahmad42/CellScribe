import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SegmentedControl } from "./segmented-control";

const options = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
];

describe("SegmentedControl (Inputs board)", () => {
  it("presses the chosen option and raises changes", async () => {
    const onChange = vi.fn();
    render(
      <SegmentedControl options={options} value="day" onChange={onChange} />,
    );
    expect(screen.getByRole("button", { name: "Day" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await userEvent.click(screen.getByRole("button", { name: "Week" }));
    expect(onChange).toHaveBeenCalledWith("week");
  });
});
// Unit tests of the segmented-control: its roles, states and events.
