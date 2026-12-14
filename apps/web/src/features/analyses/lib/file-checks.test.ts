import { describe, expect, it } from "vitest";

import { checkFile, megabytes, UPLOAD_LIMITS } from "./file-checks";

describe("E3's file checks before upload", () => {
  it("takes a CSV or Excel file within the limit", () => {
    expect(checkFile({ name: "KPI_NR_17Nov.xlsx", size: 2048 })).toBe("ready");
    expect(checkFile({ name: "kpi_daily_17nov.CSV", size: 1 })).toBe("ready");
  });

  it("refuses another type, and an empty file the API would refuse (security N4)", () => {
    expect(checkFile({ name: "notes.pdf", size: 2048 })).toBe("wrong_type");
    expect(checkFile({ name: "kpi_daily_17nov.csv", size: 0 })).toBe(
      "wrong_type",
    );
  });

  it("shows a small file as under 0.1 MB, never 0.0", () => {
    expect(megabytes(60)).toBe("< 0.1");
    expect(megabytes(4200000)).toBe("4.2");
    expect(megabytes(0)).toBe("0.0");
  });

  it("refuses a file over the limit", () => {
    const size = UPLOAD_LIMITS.max_bytes + 1;
    expect(checkFile({ name: "KPI_NR_17Nov.xlsx", size })).toBe("too_large");
  });
});
// Tests E3's checks before a file is sent: its type, an empty file, and the size limit.
