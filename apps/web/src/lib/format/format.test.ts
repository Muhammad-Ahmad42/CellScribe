import { describe, expect, it } from "vitest";

import {
  dayDistance,
  fillTemplate,
  formatClock,
  formatCount,
  formatDayWithYear,
  formatFigure,
  formatInstantDay,
  formatInstantDayWithYear,
  formatLongDate,
  formatShortDay,
  fractionDigits,
  pluralTemplate,
  shiftDay,
  zonedDay,
  zonedHour,
  zoneOffset,
} from "@/lib/format";

const ZONE = "Asia/Riyadh";
const MORNING = Date.parse("2026-11-18T05:40:00Z");

describe("lib/format in the workspace's zone (06 §12)", () => {
  it("writes clock times in the zone", () => {
    expect(formatClock("2026-11-18T03:12:00Z", ZONE)).toBe("06:12");
    expect(formatClock("2026-11-18T03:38:00Z", ZONE)).toBe("06:38");
    expect(formatClock("2026-11-18T03:12:00Z", "UTC")).toBe("03:12");
  });

  it("writes days as the screens do", () => {
    expect(formatShortDay("2026-11-17")).toBe("17 Nov");
    expect(formatDayWithYear("2026-11-17")).toBe("17 Nov 2026");
    expect(formatInstantDay("2026-11-17T22:30:00Z", ZONE)).toBe("18 Nov");
    expect(formatInstantDayWithYear("2026-11-17T03:12:00Z", ZONE)).toBe(
      "17 Nov 2026",
    );
    expect(formatLongDate(MORNING, ZONE)).toBe("Wednesday 18 Nov 2026");
  });

  it("cuts days and hours in the zone, not the browser's", () => {
    expect(zonedDay("2026-11-17T22:30:00Z", ZONE)).toBe("2026-11-18");
    expect(zonedDay("2026-11-17T22:30:00Z", "UTC")).toBe("2026-11-17");
    expect(zonedHour(MORNING, ZONE)).toBe(8);
    expect(shiftDay("2026-11-30", 1)).toBe("2026-12-01");
  });

  it("names a day against today", () => {
    expect(dayDistance("2026-11-18T03:12:00Z", MORNING, ZONE)).toBe("today");
    expect(dayDistance("2026-11-19T04:00:00Z", MORNING, ZONE)).toBe("tomorrow");
    expect(dayDistance("2026-11-17T03:12:00Z", MORNING, ZONE)).toBe(
      "yesterday",
    );
    expect(dayDistance("2026-11-20T04:00:00Z", MORNING, ZONE)).toBe("other");
  });

  it("names the zone's offset", () => {
    expect(zoneOffset(ZONE, MORNING)).toBe("UTC+03:00");
    expect(zoneOffset("UTC", MORNING)).toBe("UTC+00:00");
  });

  it("writes counts and figures with their units", () => {
    expect(formatCount(4812)).toBe("4,812");
    expect(formatFigure(51.5, "%")).toBe("51.5%");
    expect(formatFigure(41, "Mbps")).toBe("41 Mbps");
    expect(formatFigure(99, "%")).toBe("99%");
    expect(formatFigure(99, "%", fractionDigits(99.2))).toBe("99.0%");
    expect(fractionDigits(41)).toBe(0);
  });

  it("fills templates and picks the plural form", () => {
    const files = { one: "{count} file", other: "{count} files" };
    expect(pluralTemplate(files, 1)).toBe("1 file");
    expect(pluralTemplate(files, 4812)).toBe("4,812 files");
    expect(
      fillTemplate("{day} at {time} {x}", { day: "17 Nov", time: "06:12" }),
    ).toBe("17 Nov at 06:12 {x}");
  });
});
// Tests lib/format: clock times, days and the long date in Asia/Riyadh, day distances, the zone's offset, counts and figures.
