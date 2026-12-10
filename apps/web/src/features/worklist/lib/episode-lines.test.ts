import { describe, expect, it } from "vitest";

import { episodeFixtures } from "../mocks/episode.fixtures";
import { episodeSeriesFixtures } from "../mocks/episode-series.fixtures";
import { testEpisodeWords } from "../mocks/episode-test-kit";
import { impactLines, metaText, whenText } from "./episode-lines";
import { episodeTrendData, episodeTrendTable } from "./episode-trend";

const { own, shared } = testEpisodeWords;
const { ringR12, episode214 } = episodeFixtures;

describe("D3 lines", () => {
  it("D3 shows an open episode's start in the workspace time zone", () => {
    expect(whenText(ringR12, "Asia/Riyadh", own)).toBe(
      "Since 16 Nov 2026 · 01:00 · still open",
    );
    expect(whenText(ringR12, "UTC", own)).toBe(
      "Since 15 Nov 2026 · 22:00 · still open",
    );
    const daily = { ...ringR12, started_at: null };
    expect(whenText(daily, "Asia/Riyadh", own)).toBe(
      "Since 16 Nov 2026 · still open",
    );
  });

  it("D3 shows an ended episode's days and its length", () => {
    expect(whenText(episode214, "Asia/Riyadh", own)).toBe(
      "15 Nov 2026 to 17 Nov 2026 · 3 days",
    );
    expect(metaText(episode214, "Asia/Riyadh", own)).toBe(
      "15 Nov 2026 to 17 Nov 2026 · 3 days · 214 cells on 76 sites · 1 KPI",
    );
  });

  it("D3 never adds impacts in different units", () => {
    const lines = impactLines(ringR12, own);
    expect(lines).toEqual([
      "12,960 failed on PSCell change success",
      "5,410 failed on SgNB addition success",
      "6,880 users on Downlink throughput",
    ]);
    expect(lines.join(" ")).not.toMatch(/25,250|19,250|24,370/);
    const missing = {
      ...ringR12,
      impact: [
        { kpi_code: "dl_throughput", count: null, unit: "users" as const },
      ],
    };
    expect(impactLines(missing, own)).toEqual([
      "No count for Downlink throughput",
    ]);
  });

  it("D3's table view lists every point, a missing one with its reason", () => {
    const series = episodeSeriesFixtures[`${ringR12.id}:pscell_change_sr`];
    if (!series) throw new Error("no series");
    const table = episodeTrendTable(series, own, shared.noValue);
    expect(table.rows).toHaveLength(14);
    expect(table.columns).toEqual([
      "Day",
      "PSCell change success",
      "Normal range",
      "Coverage",
    ]);
    expect(table.rows[5]?.cells[0]).toBe("— No value: No rows in the files");
    const data = episodeTrendData(series, ringR12, own);
    expect(data.points[5]?.value).toBeNull();
    expect(data.episode).toMatchObject({ start: 12, end: 13 });
  });
});
// D3's lines and chart data: the start in the zone, the length, impact per unit, the table view and the episode's span.
