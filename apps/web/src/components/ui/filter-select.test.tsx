import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { FilterMultiSelect } from "./filter-multi-select";
import { FilterSelect } from "./filter-select";

const STATES = [
  { value: "all", label: "All" },
  { value: "running", label: "Running", count: 3 },
  { value: "failed", label: "Failed", count: 1 },
];

describe("list filters as dropdowns (P257)", () => {
  it("shows one choice under its visible label and offers the counts", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <FilterSelect
        label="State"
        options={STATES}
        value="all"
        onValueChange={onValueChange}
      />,
    );
    expect(screen.getByText("State")).toBeVisible();
    const box = screen.getByRole("combobox", { name: "State" });
    expect(box).toHaveTextContent("All");
    await user.click(box);
    await user.click(
      await screen.findByRole("option", { name: "Running · 3" }),
    );
    expect(onValueChange).toHaveBeenCalledWith("running");
  });

  it("shows the any word, then the chosen names, and keeps its list open", async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    const { rerender } = render(
      <FilterMultiSelect
        label="How it started"
        anyLabel="All"
        options={STATES.slice(1)}
        values={[]}
        onToggle={onToggle}
      />,
    );
    const trigger = screen.getByRole("button", { name: "How it started" });
    expect(trigger).toHaveTextContent("All");
    await user.click(trigger);
    const running = await screen.findByRole("menuitemcheckbox", {
      name: "Running · 3",
    });
    expect(running).toHaveAttribute("aria-checked", "false");
    await user.click(running);
    expect(onToggle).toHaveBeenCalledWith("running");
    expect(
      screen.getByRole("menuitemcheckbox", { name: "Failed · 1" }),
    ).toBeInTheDocument();
    rerender(
      <FilterMultiSelect
        label="How it started"
        anyLabel="All"
        options={STATES.slice(1)}
        values={["running", "failed"]}
        onToggle={onToggle}
      />,
    );
    expect(trigger).toHaveTextContent("Running, Failed");
  });
});
// Unit tests of the list filter dropdowns: the visible label, counts in the options, the any word and chosen names, an open list.
