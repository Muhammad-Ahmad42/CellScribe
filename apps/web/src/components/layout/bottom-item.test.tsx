import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AnchorHTMLAttributes } from "react";
import { describe, expect, it, vi } from "vitest";

import {
  ellipsisGlyph,
  houseGlyph,
  squareCheckGlyph,
} from "@/components/ui/icons";

import { BottomItem } from "./bottom-item";

function TestLink(props: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a data-router="yes" {...props} />;
}

describe("BottomItem (Navigation board, C1 phone)", () => {
  it("marks the current area and lights its icon pill", () => {
    const { container } = render(
      <BottomItem
        href="#approvals"
        label="Approvals"
        icon={squareCheckGlyph}
        current
      />,
    );
    const link = screen.getByRole("link", { name: "Approvals" });
    expect(link).toHaveAttribute("aria-current", "page");
    expect(link.className).toContain("aria-[current=page]:text-primary-text");
    expect(container.querySelector("span")?.className).toContain(
      "group-aria-[current=page]:bg-primary-soft-strong",
    );
  });

  it("is a button that raises a click when it has no address, as More is", async () => {
    const onClick = vi.fn();
    render(
      <BottomItem
        label="More"
        icon={ellipsisGlyph}
        onClick={onClick}
        aria-expanded={false}
      />,
    );
    const more = screen.getByRole("button", { name: "More" });
    await userEvent.click(more);
    expect(onClick).toHaveBeenCalledOnce();
    expect(more).toHaveAttribute("type", "button");
    expect(more).not.toHaveAttribute("aria-current");
  });

  it("lights More's pill for an area in its sheet without aria-current on the button", () => {
    const { container } = render(
      <BottomItem label="More" icon={ellipsisGlyph} current />,
    );
    const more = screen.getByRole("button", { name: "More" });
    expect(more).not.toHaveAttribute("aria-current");
    expect(more).toHaveAttribute("data-current");
    expect(more.className).toContain("data-current:text-primary-text");
    expect(container.querySelector("span")?.className).toContain(
      "group-data-current:bg-primary-soft-strong",
    );
  });

  it("draws the narrow form 40 wide with a 40 pill", () => {
    const { container } = render(
      <BottomItem href="#home" label="Home" icon={houseGlyph} narrow />,
    );
    expect(screen.getByRole("link").className).toContain("min-w-control");
    expect(container.querySelector("span")?.className).toContain("w-control");
  });

  it("renders through the link component it is given", () => {
    render(
      <BottomItem
        href="#home"
        label="Home"
        icon={houseGlyph}
        link={TestLink}
      />,
    );
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute(
      "data-router",
      "yes",
    );
  });
});
// Unit tests of the bottom-bar item: the current link, the More button, the narrow form and the passed link.
