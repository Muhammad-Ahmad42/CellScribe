import { describe, expect, it } from "vitest";

import { testAnalysesWords } from "../mocks/analyses-test-kit";
import { loadsFixtures } from "../mocks/loads.fixtures";
import type { LoadRun, LoadSummary } from "../schemas/load-schema";
import { arrivedToday, lineOf, linkOf, outcomeOf, pillOf } from "./load-view";

const words = testAnalysesWords();
const clock = { zone: "Asia/Riyadh", now: Date.parse("2026-11-18T05:40:00Z") };
const reference = loadsFixtures.referenceDay.data[0] as LoadSummary;
const doneRun = reference.run as LoadRun;

function shown(load: LoadSummary) {
  const outcome = outcomeOf(load, words.load);
  return {
    pill: pillOf(load, clock.zone, words.load)?.text ?? null,
    tone: pillOf(load, clock.zone, words.load)?.tone ?? null,
    line: outcome.kind === "line" ? outcome.text : outcome.total,
    link: linkOf(load, words.load)?.label ?? null,
  };
}

const withRun = (state: LoadRun["state"]): LoadSummary => ({
  ...reference,
  run: { ...doneRun, state, finished_at: null, issue_counts: null },
});

describe("the load card's view", () => {
  it("shows a load being checked as checking, never as a failure", () => {
    expect(shown(loadsFixtures.checking.data[0] as LoadSummary)).toEqual({
      pill: "Checking",
      tone: "neutral",
      line: "Data health appears when the check ends.",
      link: null,
    });
  });

  it("says no analysis has run for a loaded day without one, with no pill", () => {
    expect(shown({ ...reference, run: null })).toEqual({
      pill: null,
      tone: null,
      line: "No analysis has run yet.",
      link: null,
    });
  });

  it("keeps Load failed for a load that failed", () => {
    expect(shown(loadsFixtures.loadFailed.data[0] as LoadSummary)).toEqual({
      pill: "Load failed",
      tone: "critical",
      line: "No analysis ran. Data health shows why.",
      link: null,
    });
  });

  it.each([
    ["queued", "Analysing", "neutral"],
    ["running", "Analysing", "neutral"],
    ["stopping", "Analysing", "neutral"],
    ["failed", "Analysis failed", "critical"],
    ["cancelled", "Cancelled", "outline"],
  ] as const)(
    "shows a %s run as %s, with its progress",
    (state, pill, tone) => {
      expect(shown(withRun(state))).toMatchObject({
        pill,
        tone,
        link: "Open progress",
      });
    },
  );

  it("shows a superseded run's results, which are kept", () => {
    const run = { ...doneRun, state: "superseded" as const };
    expect(shown({ ...reference, run })).toEqual({
      pill: "Analysed 06:38",
      tone: "success",
      line: "31 issues",
      link: "Open results",
    });
  });

  it("leaves a zero severity out of the outcome", () => {
    const counts = { all: 27, critical: 0, major: 11, minor: 16 };
    const run = { ...doneRun, issue_counts: counts };
    expect(outcomeOf({ ...reference, run }, words.load)).toMatchObject({
      critical: "",
      major: "11 major",
    });
  });

  it("writes the header line in the workspace's zone", () => {
    expect(lineOf(reference, clock, words.line)).toBe(
      " · data for 17 Nov arrived at 06:12",
    );
    const utc = { ...clock, zone: "UTC" };
    expect(lineOf(reference, utc, words.line)).toBe(
      " · data for 17 Nov arrived at 03:12",
    );
    const earlier = loadsFixtures.earlier.data[0] as LoadSummary;
    expect(arrivedToday(earlier, clock)).toBe(false);
    expect(lineOf(earlier, clock, words.line)).toBe(
      " · no data has arrived today",
    );
  });
});
// Tests the load card's view (D1 §8): every load and run state's pill, line and link, zero parts left out, and the zoned header line.
