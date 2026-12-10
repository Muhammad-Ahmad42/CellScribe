import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TopBar } from "./top-bar";

describe("TopBar (Navigation board, C1)", () => {
  it("is the page banner, with the start content and the end group", () => {
    render(
      <TopBar actions={<button type="button">{"Help"}</button>}>
        <button type="button">{"North region"}</button>
      </TopBar>,
    );
    const banner = screen.getByRole("banner");
    expect(banner).toContainElement(
      screen.getByRole("button", { name: "North region" }),
    );
    expect(
      screen.getByRole("button", { name: "Help" }).parentElement?.className,
    ).toContain("ms-auto");
  });

  it("takes the shell form by default: 48 on phones, 64 from tablets", () => {
    render(<TopBar />);
    const banner = screen.getByRole("banner");
    expect(banner.className).toContain("h-topbar-phone");
    expect(banner.className).toContain("tablet:min-h-topbar-app");
    expect(banner.className).toContain("desktop:px-page-inline");
    expect(banner.className).toContain("wide:px-[max(");
  });

  it("keeps the class form, 56 high, outside the shell", () => {
    render(<TopBar shell={false} />);
    const banner = screen.getByRole("banner");
    expect(banner.className).toContain("h-topbar");
    expect(banner.className).not.toContain("h-topbar-phone");
  });

  it("turns to glass with its foot line once content is under it (B43, C1 §4.2)", () => {
    const { rerender } = render(<TopBar />);
    const banner = screen.getByRole("banner");
    expect(banner.className).toContain("bg-topbar");
    expect(banner.className).not.toContain("glass");
    rerender(<TopBar scrolled />);
    expect(banner.className).toContain("glass");
    expect(banner.className).toContain("border-t-0");
    expect(banner.className).not.toContain("bg-topbar");
  });

  it("drops its blur while an overlay is open, so two blurs at most stack (P56)", () => {
    render(<TopBar scrolled />);
    expect(screen.getByRole("banner").className).toContain(
      "[body:has([data-glass-overlay])_&]:backdrop-filter-none",
    );
  });
});
// Unit tests of the top bar: the banner landmark, the end group, the shell and class forms, and the scrolled glass.
