import { render, screen } from "@testing-library/react";
import NextLink from "next/link";
import type { AnchorHTMLAttributes } from "react";
import { describe, expect, it } from "vitest";

import {
  activityGlyph,
  houseGlyph,
  slidersHorizontalGlyph,
  squareCheckGlyph,
} from "@/components/ui/icons";

import type { LinkComponent } from "./nav-item";
import { Rail, type RailEntry } from "./rail";

const home = {
  href: "#start",
  label: "CellScribe home",
  wordmark: "CellScribe",
};

const groups: RailEntry[][] = [
  [
    {
      id: "home",
      label: "Home",
      href: "#home",
      icon: houseGlyph,
      current: true,
    },
  ],
  [],
  [
    {
      id: "analyses",
      label: "Analyses",
      href: "#analyses",
      icon: activityGlyph,
    },
    {
      id: "approvals",
      label: "Approvals",
      href: "#approvals",
      icon: squareCheckGlyph,
      count: "3",
      countLabel: ", 3 waiting for you",
    },
  ],
];

const foot: RailEntry[] = [
  {
    id: "settings",
    label: "Settings",
    href: "#settings",
    icon: slidersHorizontalGlyph,
  },
];

function TestLink(props: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a data-router="yes" {...props} />;
}

describe("Rail (Navigation board, C1)", () => {
  it("is the main navigation, with the logo row linking home", () => {
    render(<Rail label="Main" home={home} groups={groups} foot={foot} />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(nav.className).toContain("bg-rail-panel");
    expect(
      screen.getByRole("link", { name: "CellScribe home" }),
    ).toHaveAttribute("href", "#start");
    expect(screen.getByText("CellScribe").className).toContain("text-wordmark");
  });

  it("draws a divider only between groups that show an item", () => {
    const { container } = render(
      <Rail label="Main" home={home} groups={groups} foot={foot} />,
    );
    expect(container.querySelectorAll("hr")).toHaveLength(1);
  });

  it("lists every area, the current one marked, and the foot last", () => {
    render(<Rail label="Main" home={home} groups={groups} foot={foot} />);
    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "#start",
      "#home",
      "#analyses",
      "#approvals",
      "#settings",
    ]);
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      screen.getByRole("link", { name: "Settings" }).parentElement?.className,
    ).toContain("mt-auto");
  });

  it("draws the 64-wide icon form without dividers or the wordmark", () => {
    const { container } = render(
      <Rail label="Main" home={home} groups={groups} foot={foot} compact />,
    );
    expect(screen.getByRole("navigation").className).toContain("w-rail-icon");
    expect(container.querySelector("hr")).toBeNull();
    expect(screen.queryByText("CellScribe")).toBeNull();
    expect(
      screen.getByRole("link", { name: "Approvals, 3 waiting for you" }),
    ).toBeInTheDocument();
  });

  it("draws a head of the caller's in place of the logo row", () => {
    render(
      <Rail
        label="Main"
        head={<span>Board head</span>}
        groups={groups}
        foot={foot}
      />,
    );
    expect(screen.getByText("Board head")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "CellScribe home" })).toBeNull();
  });

  it("renders every link through the link component it is given", () => {
    render(<Rail label="Main" home={home} groups={groups} link={TestLink} />);
    for (const link of screen.getAllByRole("link")) {
      expect(link).toHaveAttribute("data-router", "yes");
    }
  });

  it("accepts the router's own link", () => {
    const routerLink: LinkComponent = NextLink;
    render(<Rail label="Main" home={home} groups={groups} link={routerLink} />);
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute(
      "href",
      "#home",
    );
  });

  it("wraps each item as the caller asks, as the icon rail's tooltips do (B43)", () => {
    render(
      <Rail
        label="Main"
        home={home}
        groups={groups}
        foot={foot}
        compact
        renderItem={(entry, item) => (
          <span data-testid={`wrapped-${entry.id}`}>{item}</span>
        )}
      />,
    );
    expect(screen.getByTestId("wrapped-approvals")).toContainElement(
      screen.getByRole("link", { name: "Approvals, 3 waiting for you" }),
    );
    expect(screen.getByTestId("wrapped-settings")).toBeInTheDocument();
  });
});
// Unit tests of the rail: its landmark and head, the dividers, the order of areas, the icon form, the passed link and wrapped items.
