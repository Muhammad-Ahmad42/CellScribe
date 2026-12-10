import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { circleCheckGlyph } from "@/components/ui/icons";

import { Banner } from "./banner";

function markOf(nudge?: "always" | "phone") {
  const { container } = render(
    <Banner tone="success" icon={circleCheckGlyph} nudge={nudge}>
      {"Sent"}
    </Banner>,
  );
  return container.querySelector("svg");
}

describe("Banner", () => {
  it("nudges its icon to the first line at every width by default", () => {
    const mark = markOf();
    expect(mark).toHaveClass("mt-icon-nudge");
    expect(mark).not.toHaveClass("tablet:mt-0");
  });

  it("drops the nudge from tablet up when only phones need it", () => {
    const mark = markOf("phone");
    expect(mark).toHaveClass("mt-icon-nudge", "tablet:mt-0");
  });
});
// Unit tests of the Banner's icon nudge: at every width by default, or on phones only for a centred banner (F5 approved).
