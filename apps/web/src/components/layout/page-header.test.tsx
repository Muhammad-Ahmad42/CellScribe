import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PageHeader } from "./page-header";

describe("PageHeader (D1, E6, D4, E7, F5)", () => {
  it("draws the plain header: the title, its line and the actions (D1, E7)", () => {
    const { container } = render(
      <PageHeader
        title="Approvals"
        description="Nothing here leaves CellScribe until the named person approves it"
        actions={<button type="button">{"Upload files"}</button>}
      />,
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "Approvals" }).className,
    ).toContain("text-page-title");
    expect(container.firstElementChild?.className).toContain("justify-between");
    expect(
      screen.getByText(/Nothing here leaves/).parentElement?.className,
    ).toContain("gap-stack-text");
    expect(
      screen.getByRole("button", { name: "Upload files" }),
    ).toBeInTheDocument();
  });

  it("puts the breadcrumbs 8 above the title row (E6, D4, F5)", () => {
    const { container } = render(
      <PageHeader
        title="Analysis results · 17 Nov"
        crumbs={<nav aria-label="Breadcrumb" />}
        className="mt-2"
      />,
    );
    const root = container.firstElementChild;
    expect(root?.className).toContain("gap-2");
    expect(root?.className).toContain("mt-2");
    expect(root?.firstElementChild?.tagName).toBe("NAV");
  });

  it("sets the marks beside the meta line, 6 below the title (D4, F5)", () => {
    render(
      <PageHeader
        title="NR_0412_2 · PSCell change success"
        description="17 Nov · site 0412, sector 2"
        marks={<span>{"Critical"}</span>}
        marksGap="wide"
      />,
    );
    const row = screen.getByText("Critical").parentElement;
    expect(row).toContainElement(screen.getByText(/site 0412/));
    expect(row?.className).toContain("gap-x-3");
    expect(row?.parentElement?.className).toContain("gap-stack-tight");
  });
});
// Unit tests of the page header: the plain form, the form under breadcrumbs, and marks beside the meta line.
