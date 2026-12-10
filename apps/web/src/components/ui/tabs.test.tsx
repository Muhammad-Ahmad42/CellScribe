import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Tabs } from "./tabs";

const items = [
  { value: "you", label: "Waiting for you · 3", content: "Three for you" },
  {
    value: "others",
    label: "Waiting for others · 5",
    content: "Five for others",
  },
  { value: "decided", label: "Decided today · 4", content: "Four decided" },
];

describe("Tabs (Navigation board, E7)", () => {
  it("is a named tab list with the first tab selected and its panel shown", () => {
    render(<Tabs label="Approvals" items={items} defaultValue="you" />);
    expect(
      screen.getByRole("tablist", { name: "Approvals" }),
    ).toBeInTheDocument();
    const selected = screen.getByRole("tab", { name: "Waiting for you · 3" });
    expect(selected).toHaveAttribute("aria-selected", "true");
    expect(selected.className).toContain("aria-selected:border-primary");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Three for you");
  });

  it("positions its list, so hidden text in a tab that scrolls sideways stays inside the page width", () => {
    render(<Tabs label="Approvals" items={items} defaultValue="you" />);
    expect(screen.getByRole("tablist").className).toMatch(/(^| )relative( |$)/);
  });

  it("switches panel on a click", async () => {
    render(<Tabs label="Approvals" items={items} defaultValue="you" />);
    await userEvent.click(
      screen.getByRole("tab", { name: "Decided today · 4" }),
    );
    expect(
      screen.getByRole("tab", { name: "Decided today · 4" }),
    ).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Four decided");
  });

  it("moves between tabs with the arrow keys", async () => {
    const onValueChange = vi.fn();
    render(
      <Tabs
        label="Approvals"
        items={items}
        defaultValue="you"
        onValueChange={onValueChange}
      />,
    );
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    expect(
      screen.getByRole("tab", { name: "Waiting for others · 5" }),
    ).toHaveFocus();
    expect(onValueChange).toHaveBeenCalledWith("others");
  });

  it("follows a controlled value and pins a demo state for the gallery", () => {
    render(
      <Tabs
        label="Cell"
        value="others"
        items={[{ ...items[0]!, demo: "hover" }, items[1]!]}
      />,
    );
    expect(
      screen.getByRole("tab", { name: "Waiting for others · 5" }),
    ).toHaveAttribute("aria-selected", "true");
    expect(
      screen.getByRole("tab", { name: "Waiting for you · 3" }),
    ).toHaveAttribute("data-demo", "hover");
  });
});
// Unit tests of the tabs: the named list, selection by click and arrow keys, the controlled value and a pinned state.
