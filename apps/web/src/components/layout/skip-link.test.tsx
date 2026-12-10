import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { SkipLink } from "./skip-link";

describe("SkipLink (C1, P57)", () => {
  it("is the first tab stop and points at main", async () => {
    render(
      <>
        <SkipLink label="Skip to main content" />
        <a href="#home">{"Home"}</a>
      </>,
    );
    await userEvent.tab();
    const link = screen.getByRole("link", { name: "Skip to main content" });
    expect(link).toHaveFocus();
    expect(link).toHaveAttribute("href", "#main");
  });

  it("stays hidden until focused, then shows as a small secondary button", () => {
    render(<SkipLink label="Skip to main content" />);
    const link = screen.getByRole("link");
    expect(link.className).toContain("not-focus:sr-only");
    expect(link.className).toContain("h-control-sm");
    expect(link.className).toContain("bg-control-fill");
    expect(link.className).toContain("start-3");
  });

  it("can point at another target", () => {
    render(<SkipLink label="Skip to the page" target="content" />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "#content");
  });
});
// Unit tests of the skip link: the first tab stop, its target, and its hidden-until-focused look.
