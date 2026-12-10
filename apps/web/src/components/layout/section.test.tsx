import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Section } from "./section";

describe("Section (05 §6.3)", () => {
  it("is a region named by its h2 and holds its content", () => {
    render(
      <Section
        title="Key KPIs"
        actions={<button type="button">Open map</button>}
      >
        <p>Body</p>
      </Section>,
    );
    const region = screen.getByRole("region", { name: "Key KPIs" });
    expect(
      screen.getByRole("heading", { level: 2, name: "Key KPIs" }),
    ).toBeInTheDocument();
    expect(region).toHaveTextContent("Body");
    expect(
      screen.getByRole("button", { name: "Open map" }),
    ).toBeInTheDocument();
  });

  it("keeps a caller's class", () => {
    render(<Section title="A" className="mt-6" />);
    expect(screen.getByRole("region").className).toContain("mt-6");
  });
});
// Unit tests of the page Section: region name, heading, actions and class merge.
