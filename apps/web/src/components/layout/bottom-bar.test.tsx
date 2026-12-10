import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ellipsisGlyph, houseGlyph } from "@/components/ui/icons";

import { BottomBar } from "./bottom-bar";
import { BottomItem } from "./bottom-item";

describe("BottomBar (Navigation board, C1 phone)", () => {
  it("is a named navigation holding its items", () => {
    render(
      <BottomBar label="Main">
        <BottomItem href="#home" label="Home" icon={houseGlyph} current />
        <BottomItem label="More" icon={ellipsisGlyph} />
      </BottomBar>,
    );
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(nav.className).toContain("h-bottombar");
    expect(nav).toContainElement(screen.getByRole("link", { name: "Home" }));
    expect(nav).toContainElement(screen.getByRole("button", { name: "More" }));
  });
});
// Unit test of the bottom bar: a named navigation row that holds its items.
