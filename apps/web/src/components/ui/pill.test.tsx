import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  checkGlyph,
  clockGlyph,
  octagonAlertGlyph,
} from "@/components/ui/icons";

import { Pill } from "./pill";

describe("Pill (05 §3.3)", () => {
  it("shows a status as an icon and a word, never by colour alone", () => {
    const { container } = render(
      <Pill tone="critical" icon={octagonAlertGlyph}>
        {"Critical"}
      </Pill>,
    );
    expect(screen.getByText("Critical")).toBeInTheDocument();
    expect(container.querySelector("svg")).not.toBeNull();
    const { className } = container.firstElementChild ?? { className: "" };
    expect(className).toContain("bg-(--pill-tint)");
    expect(className).toContain("[--pill-tint:var(--color-critical-soft)]");
  });

  it("keeps the panel under its soft tint in a selected table row (P139)", () => {
    const { container } = render(
      <Pill tone="critical" icon={octagonAlertGlyph}>
        {"Critical"}
      </Pill>,
    );
    expect(container.firstElementChild?.className).toContain(
      "group-aria-selected/row:pill-ground",
    );
  });

  it("sits on its solid ground with ground, over glass or the image (05 §7, Q14)", () => {
    const { container } = render(
      <Pill tone="warning" icon={clockGlyph} ground>
        {"Live updates paused"}
      </Pill>,
    );
    const { className } = container.firstElementChild ?? { className: "" };
    expect(className).toContain("pill-ground");
    expect(className).not.toContain("bg-(--pill-tint)");
  });

  it("leaves the outline pill without a tint", () => {
    const { container } = render(
      <Pill tone="outline">{"Not enough data"}</Pill>,
    );
    expect(container.firstElementChild?.className).not.toContain("pill-ground");
  });

  it("uses the small icon in the small size", () => {
    const { container } = render(
      <Pill size="sm" icon={checkGlyph}>
        {"Sent"}
      </Pill>,
    );
    expect(container.querySelector("svg")?.getAttribute("class")).toContain(
      "size-pill-icon-sm",
    );
  });
});
// Unit tests of the Pill: icon plus word, its tone, its ground in a selected row or when asked, and its small size.
