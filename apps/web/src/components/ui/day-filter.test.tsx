import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DayFilter, type DayFilterProps } from "./day-filter";

const props: DayFilterProps = {
  day: "2026-11-17",
  today: "2026-11-18",
  text: "17 Nov 2026",
  chooseLabel: "Choose a day, now 17 Nov 2026",
  groupLabel: "Day",
  previousLabel: "Previous day",
  nextLabel: "Next day",
  nextReason: "Today is the latest day",
  onChange: vi.fn(),
};

describe("DayFilter (Inputs board · Filters)", () => {
  it("steps one day back and forward, Next stopping on today", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<DayFilter {...props} onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: "Previous day" }));
    expect(onChange).toHaveBeenLastCalledWith("2026-11-16");
    await user.click(screen.getByRole("button", { name: "Next day" }));
    expect(onChange).toHaveBeenLastCalledWith("2026-11-18");
    rerender(<DayFilter {...props} day="2026-11-18" onChange={onChange} />);
    expect(screen.getByRole("button", { name: "Next day" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("keeps Next focusable on today, gives its reason and does not step", async () => {
    const onChange = vi.fn();
    render(<DayFilter {...props} day="2026-11-18" onChange={onChange} />);
    const next = screen.getByRole("button", { name: "Next day" });
    expect(next).not.toBeDisabled();
    expect(next).toHaveAccessibleDescription("Today is the latest day");
    await userEvent.setup().click(next);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("starts from today when no day is chosen", async () => {
    const onChange = vi.fn();
    render(
      <DayFilter {...props} day={null} text="Any day" onChange={onChange} />,
    );
    expect(screen.getByRole("button", { name: "Next day" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Previous day" }));
    expect(onChange).toHaveBeenCalledWith("2026-11-17");
  });

  it("names the group and the day button, and takes a day from the picker", () => {
    const onChange = vi.fn();
    const { container } = render(<DayFilter {...props} onChange={onChange} />);
    expect(screen.getByRole("group", { name: "Day" })).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Choose a day, now 17 Nov 2026" }),
    ).toHaveTextContent("17 Nov 2026");
    const picker = container.querySelector("input[type=date]")!;
    expect(picker).toHaveAttribute("max", "2026-11-18");
    fireEvent.change(picker, { target: { value: "2026-11-10" } });
    expect(onChange).toHaveBeenCalledWith("2026-11-10");
  });
});
// Unit tests of the Day control: previous and next day, Next disabled on today, its labels, and the browser's own date picker.
