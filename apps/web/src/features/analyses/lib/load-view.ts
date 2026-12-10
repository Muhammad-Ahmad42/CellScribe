import {
  circleCheckGlyph,
  circleXGlyph,
  clockGlyph,
} from "@/components/ui/icons";
import type { PillLook } from "@/components/ui/pill";
import {
  dayDistance,
  fillTemplate,
  formatClock,
  formatShortDay,
  pluralTemplate,
  type ZoneClock,
} from "@/lib/format";

import type { LoadRun, LoadSummary } from "../schemas/load-schema";
import type { AnalysesWords } from "./analyses-words";

type LoadWords = AnalysesWords["load"];

export type LoadPill = PillLook & { text: string };

export type LoadOutcome =
  | { kind: "issues"; total: string; critical: string; major: string }
  | { kind: "line"; text: string };

export type LoadLink = {
  kind: "results" | "progress";
  label: string;
  name: string;
  runId: string;
};

export function arrivedToday(load: LoadSummary, clock: ZoneClock): boolean {
  if (load.stale) return false;
  return dayDistance(load.arrived_at, clock.now, clock.zone) === "today";
}

export function lineOf(
  load: LoadSummary,
  clock: ZoneClock,
  words: AnalysesWords["line"],
): string {
  if (!arrivedToday(load, clock)) return words.notToday;
  return fillTemplate(words.arrived, {
    day: formatShortDay(load.day),
    time: formatClock(load.arrived_at, clock.zone),
  });
}

const hasResults = (run: LoadRun) =>
  run.state === "done" || run.state === "superseded";

function runPill(run: LoadRun, zone: string, words: LoadWords): LoadPill {
  if (run.state === "failed") {
    const text = words.analysisFailed;
    return { tone: "critical", icon: circleXGlyph, text };
  }
  if (run.state === "cancelled") {
    return { tone: "outline", icon: circleXGlyph, text: words.cancelled };
  }
  if (hasResults(run) && run.finished_at) {
    const time = formatClock(run.finished_at, zone);
    const text = fillTemplate(words.analysed, { time });
    return { tone: "success", icon: circleCheckGlyph, text };
  }
  return { tone: "neutral", icon: clockGlyph, text: words.analysing };
}

export function pillOf(
  load: LoadSummary,
  zone: string,
  words: LoadWords,
): LoadPill | null {
  if (load.state === "failed") {
    return { tone: "critical", icon: circleXGlyph, text: words.loadFailed };
  }
  if (load.run) return runPill(load.run, zone, words);
  if (load.state === "checking") {
    return { tone: "neutral", icon: clockGlyph, text: words.checking };
  }
  return null;
}

function waitingLine(load: LoadSummary, words: LoadWords): string | null {
  if (load.state === "failed") return words.notLoaded;
  if (!load.run) {
    return load.state === "checking" ? words.checkingLine : words.noRun;
  }
  if (load.run.state === "failed" || load.run.state === "cancelled") {
    return words.failed;
  }
  return hasResults(load.run) ? null : words.running;
}

export function outcomeOf(load: LoadSummary, words: LoadWords): LoadOutcome {
  const line = waitingLine(load, words);
  if (line) return { kind: "line", text: line };
  const counts = load.run?.issue_counts;
  if (!counts) return { kind: "line", text: words.running };
  const part = (template: string, count: number) =>
    count ? fillTemplate(template, { count }) : "";
  return {
    kind: "issues",
    total: pluralTemplate(words.issues, counts.all),
    critical: part(words.critical, counts.critical),
    major: part(words.major, counts.major),
  };
}

export function linkOf(load: LoadSummary, words: LoadWords): LoadLink | null {
  const { run } = load;
  if (!run) return null;
  const day = formatShortDay(load.day);
  const name = (template: string) => fillTemplate(template, { day });
  return hasResults(run)
    ? {
        kind: "results",
        label: words.openResults,
        name: name(words.openResultsName),
        runId: run.id,
      }
    : {
        kind: "progress",
        label: words.openProgress,
        name: name(words.openProgressName),
        runId: run.id,
      };
}

export function factsOf(load: LoadSummary, words: LoadWords) {
  return fillTemplate(words.facts, {
    day: formatShortDay(load.day),
    files: pluralTemplate(words.files, load.file_count),
    cells: pluralTemplate(words.cells, load.cell_count),
  });
}
// What D1's load parts show for the newest load (D1 §8): the header line, the card's pill, its outcome line, its link and facts.
