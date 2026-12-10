import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { lockGlyph } from "@/components/ui/icons";

import { EmptyPage } from "./empty-page";

describe("EmptyPage (05 §11)", () => {
  it("draws a circled icon, a heading at the chosen level and the lines", () => {
    const { container } = render(
      <EmptyPage
        icon={lockGlyph}
        title="Closed"
        description="Why"
        note="Ask"
        headingLevel="h1"
      >
        <button type="button">Go</button>
      </EmptyPage>,
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "Closed" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Why")).toBeInTheDocument();
    expect(screen.getByText("Ask")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Go" })).toBeInTheDocument();
    expect(container.querySelector(".rounded-full")).not.toBeNull();
  });

  it("defaults to an h2 and omits the action row with no children", () => {
    const { container } = render(
      <EmptyPage icon={lockGlyph} title="T" description="D" />,
    );
    expect(screen.getByRole("heading", { level: 2 })).toBeInTheDocument();
    expect(container.querySelectorAll("button")).toHaveLength(0);
  });
});
// Unit tests of the full-page empty state: icon circle, heading level, lines and actions.
