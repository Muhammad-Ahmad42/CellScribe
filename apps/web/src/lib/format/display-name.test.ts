import { describe, expect, it } from "vitest";

import { displayName } from "./display-name";

describe("displayName (security W2)", () => {
  it("removes the hidden direction marks and keeps the rest", () => {
    expect(displayName("KPI_‮xslx.17Nov.csv")).toBe("KPI_xslx.17Nov.csv");
    expect(displayName("⁦kpi_daily_17nov.csv⁩")).toBe("kpi_daily_17nov.csv");
    expect(displayName("KPI_NR_17Nov.xlsx")).toBe("KPI_NR_17Nov.xlsx");
  });
});
// Tests a file name as shown: the direction marks that could make it read as another file are removed.
