import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { FigureLink } from "./figure-link";

describe("FigureLink (05 §10.1)", () => {
  it("is a button that opens its source", async () => {
    const onClick = vi.fn();
    render(<FigureLink onClick={onClick}>{"956"}</FigureLink>);
    await userEvent.click(screen.getByRole("button", { name: "956" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("draws the dotted, note and reply variants", () => {
    render(
      <>
        <FigureLink>{"a"}</FigureLink>
        <FigureLink variant="note">{"b"}</FigureLink>
        <FigureLink variant="reply">{"c"}</FigureLink>
      </>,
    );
    expect(screen.getByText("a").className).toContain("figure-link");
    expect(screen.getByText("b").className).toContain("figure-note");
    expect(screen.getByText("c").className).toContain("figure-ref");
  });

  it("marks the open state", () => {
    render(<FigureLink open>{"x"}</FigureLink>);
    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(button.className).toContain("bg-accent-soft");
  });

  it("says it is closed when not open", () => {
    render(<FigureLink>{"y"}</FigureLink>);
    expect(screen.getByRole("button")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });
});
// Unit tests of the FigureLink: the button role, its three variants and the open state.
