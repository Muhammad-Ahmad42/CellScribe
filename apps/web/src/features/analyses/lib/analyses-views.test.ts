import { describe, expect, it } from "vitest";

import { testAnalysesWords } from "../mocks/analyses-test-kit";
import { networkFixtures } from "../mocks/network.fixtures";
import { runsFixtures } from "../mocks/runs.fixtures";
import type { KeyKpi } from "../schemas/network-schema";
import { heatmapLabel, heatmapRows, heatmapTable } from "./heatmap-view";
import { crumbOf, metaOf, stageOf } from "./run-view";
import { sparkDomain } from "./spark-domain";
import { episodeLine, issueParts, noteParts } from "./stats-view";

const words = testAnalysesWords();
const clock = { zone: "Asia/Riyadh", now: Date.parse("2026-11-18T05:40:00Z") };

describe("E6's run views", () => {
  it("name a run as E1 does and write its meta line in the zone", () => {
    const run = runsFixtures.day17Nov;
    expect(crumbOf(run, words.run)).toBe("Daily load · 17 Nov");
    expect(metaOf(run, clock, words.run, words.load)).toBe(
      "Finished 06:38 · 4 files · 956 cells · data health 92 of 100",
    );
    const later = { ...clock, now: Date.parse("2026-11-20T05:40:00Z") };
    expect(metaOf(run, later, words.run, words.load)).toMatch(
      /^Finished 18 Nov · 06:38/,
    );
    expect(stageOf(runsFixtures.running)).toBe("running");
  });

  it("say a missing data health score in words, never as a figure", () => {
    expect(metaOf(runsFixtures.notScored, clock, words.run, words.load)).toBe(
      "Finished 06:38 · 4 files · 956 cells · data health not scored",
    );
  });

  it("write the stat lines with zero parts left out", () => {
    const summary = runsFixtures.day17Nov.summary;
    if (!summary) throw new Error("no fixture");
    const parts = issueParts(summary, words.stats, words.load);
    expect(parts.map((part) => part.text)).toEqual([
      "4 critical",
      "11 major",
      "16 minor",
    ]);
    expect(episodeLine(summary, words.stats)).toBe(
      "32 cells folded into 2 rows",
    );
    const notes = { ...summary.notes, for_you: 0 };
    expect(noteParts({ ...summary, notes }, words.stats)).toEqual([
      "5 for others",
      "9 approved",
    ]);
  });
});

describe("D1's network views", () => {
  it("scale each key KPI's sparkline so its band sits as the board draws it", () => {
    const bandOf = (kpi: KeyKpi | undefined) => {
      if (!kpi?.trend.band) throw new Error("no band");
      const [low, high] = sparkDomain(kpi.trend) ?? [0, 1];
      const y = (value: number) => 25 - (22 * (value - low)) / (high - low);
      const { band } = kpi.trend;
      return [Math.round(y(band.high)), Math.round(y(band.low))];
    };
    const [availability, pscell, throughput, drops] =
      networkFixtures.kpiSummary.data;
    expect(bandOf(availability)).toEqual([5, 12]);
    expect(bandOf(pscell)).toEqual([6, 13]);
    expect(bandOf(throughput)).toEqual([6, 13]);
    expect(bandOf(drops)).toEqual([14, 21]);
  });

  it("name the heatmap with its days and its critical days", () => {
    expect(heatmapLabel(networkFixtures.networkHealth, words.health)).toBe(
      "Heatmap of 6 groups over 14 days, 4 to 17 Nov. Critical days: North on 16 and 17 Nov, Central on 17 Nov.",
    );
  });

  it("mark a day without a level as missing, in the squares and the table", () => {
    const south = heatmapRows(networkFixtures.networkGaps)[1];
    expect(south?.days[4]).toMatchObject({ missing: true });
    expect(south?.days.filter((day) => day.missing)).toHaveLength(1);
    const table = heatmapTable(networkFixtures.networkGaps, words.health);
    expect(table.rows[1]?.cells[4]).toBe("No data");
  });
});
// Tests E6's and D1's views: the run's crumb and meta, a missing score in words, stat lines, sparkline scale and the heatmap's words.
