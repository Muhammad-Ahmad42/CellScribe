import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Card } from "./card";

describe("Card (Cards board)", () => {
  it("does not lift by default", () => {
    render(<Card data-testid="card">{"Body"}</Card>);
    expect(screen.getByTestId("card").className).not.toContain(
      "shadow-(--shadow-overlay)",
    );
  });

  it("keeps its backdrop, and drops it when nested", () => {
    render(
      <>
        <Card data-testid="plain">{"Body"}</Card>
        <Card nested data-testid="nested">
          {"Body"}
        </Card>
      </>,
    );
    expect(screen.getByTestId("plain").className).toContain("panel-backdrop");
    expect(screen.getByTestId("plain").className).not.toContain("none");
    expect(screen.getByTestId("nested").className).toContain(
      "panel-backdrop-none",
    );
  });

  it("lifts to the overlay shadow on hover when clickable", () => {
    render(
      <Card clickable data-testid="card">
        {"Body"}
      </Card>,
    );
    const { className } = screen.getByTestId("card");
    expect(className).toContain("hover:shadow-(--shadow-overlay)");
    expect(className).toContain("transition-shadow");
    expect(className).toContain("focus-visible:focus-ring");
  });

  it("can be a link and still lift", () => {
    render(
      <Card asChild clickable>
        <a href="https://example.com">{"Open issue"}</a>
      </Card>,
    );
    expect(
      screen.getByRole("link", { name: "Open issue" }).className,
    ).toContain("hover:shadow-(--shadow-overlay)");
  });
});
// Unit tests of the Card: its default look, the nested form, and the clickable lift with its focus ring.
