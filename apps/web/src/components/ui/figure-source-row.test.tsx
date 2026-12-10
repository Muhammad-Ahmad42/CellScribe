import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { FigureSourceRow } from "./figure-source-row";

describe("FigureSourceRow", () => {
  it("shows the label, the figure and the sources", () => {
    render(
      <FigureSourceRow
        label="Drop rate"
        figure="2.4 %"
        sources={<button type="button">{"kpi.csv"}</button>}
      />,
    );
    expect(screen.getByText("Drop rate")).toBeInTheDocument();
    expect(screen.getByText("2.4 %").className).toContain("tabular-nums");
    expect(screen.getByRole("button", { name: "kpi.csv" })).toBeInTheDocument();
  });
});
// Unit tests of the FigureSourceRow: label, figure and sources.
