import { render, screen } from "@testing-library/react";
import type { AnchorHTMLAttributes } from "react";
import { describe, expect, it } from "vitest";

import {
  activityGlyph,
  houseGlyph,
  squareCheckGlyph,
} from "@/components/ui/icons";

import { NavItem } from "./nav-item";

function TestLink(props: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a data-router="yes" {...props} />;
}

describe("NavItem (Navigation board, C1)", () => {
  it("marks the current area as the page and draws the current pill", () => {
    render(<NavItem href="#home" label="Home" icon={houseGlyph} current />);
    const link = screen.getByRole("link", { name: "Home" });
    expect(link).toHaveAttribute("aria-current", "page");
    expect(link.className).toContain("bg-nav-active");
    expect(link.className).not.toContain("hover:bg-rail-hover");
  });

  it("leaves other areas unmarked, with the hover colours", () => {
    render(<NavItem href="#analyses" label="Analyses" icon={activityGlyph} />);
    const link = screen.getByRole("link", { name: "Analyses" });
    expect(link).not.toHaveAttribute("aria-current");
    expect(link.className).toContain("hover:bg-rail-hover");
  });

  it("shows the count to the eye and its words to screen readers", () => {
    render(
      <NavItem
        href="#approvals"
        label="Approvals"
        icon={squareCheckGlyph}
        count="3"
        countLabel=", 3 waiting for you"
      />,
    );
    expect(
      screen.getByRole("link", { name: "Approvals, 3 waiting for you" }),
    ).toBeInTheDocument();
    const count = screen.getByText("3");
    expect(count).toHaveAttribute("aria-hidden", "true");
    expect(count.className).toContain("bg-rail-count");
  });

  it("tints the count inside the current item", () => {
    render(<NavItem href="#approvals" label="Approvals" count="3" current />);
    expect(screen.getByText("3").className).toContain("bg-nav-count-current");
  });

  it("keeps its name but hides the label and count in the icon form", () => {
    render(
      <NavItem
        href="#approvals"
        label="Approvals"
        icon={squareCheckGlyph}
        count="3"
        countLabel=", 3 waiting for you"
        compact
      />,
    );
    const link = screen.getByRole("link", {
      name: "Approvals, 3 waiting for you",
    });
    expect(link.className).toContain("size-control");
    expect(screen.queryByText("3")).toBeNull();
    expect(
      screen.getByText("Approvals, 3 waiting for you").className,
    ).toContain("sr-only");
  });

  it("grows to the touch row height for the menu sheet", () => {
    render(<NavItem href="#reports" label="Reports" size="touch" />);
    const link = screen.getByRole("link", { name: "Reports" });
    expect(link.className).toContain("h-control-touch");
    expect(link.className).not.toContain("h-nav-item");
  });

  it("renders through the link component it is given", () => {
    render(<NavItem href="#home" label="Home" link={TestLink} />);
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute(
      "data-router",
      "yes",
    );
  });

  it("leaves its own fill to a sliding pill passed in, drawn behind the label", () => {
    render(
      <NavItem
        href="#home"
        label="Home"
        current
        pill={<span data-testid="pill" />}
      />,
    );
    const link = screen.getByRole("link", { name: "Home" });
    expect(link.firstElementChild).toBe(screen.getByTestId("pill"));
    expect(link.className).toContain("isolate");
    expect(link.className).toContain("bg-transparent");
    expect(link.className).not.toContain("bg-nav-active");
  });

  it("rounds the current icon as a soft square (P243), the others less", () => {
    const { rerender } = render(
      <NavItem href="#home" label="Home" icon={houseGlyph} compact />,
    );
    expect(screen.getByRole("link").className).toContain("rounded-md");
    rerender(
      <NavItem href="#home" label="Home" icon={houseGlyph} compact current />,
    );
    expect(screen.getByRole("link").className).toContain("rounded-control-lg");
    expect(screen.getByRole("link").className).not.toContain("rounded-md");
  });
});
// Unit tests of the rail item: the current page, the count, the icon and touch forms, the passed link and the sliding pill.
