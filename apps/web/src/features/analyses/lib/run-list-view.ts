import {
  dayDistance,
  fillTemplate,
  formatClock,
  formatInstantDay,
  pluralTemplate,
  type ZoneClock,
} from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { RunListItem } from "../schemas/run-list-schema";
import { runLabel, scopeLine } from "./run-label";
import { endsAtResults, stateLook } from "./run-state-look";
import type { RunsWords } from "./runs-words";

export type FigureView = {
  text: string | null;
  name: string | null;
  reason: string;
};

export type RowView = {
  id: string;
  href: string;
  label: string;
  scope: string;
  trigger: string;
  time: string;
  files: { text: string; tip: string | null; partial: boolean };
  health: FigureView;
  issues: FigureView & { counts: RunListItem["issue_counts"] };
  state: ReturnType<typeof stateLook> & { word: string; tip: string | null };
};

const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

function timeOf(item: RunListItem, clock: ZoneClock, words: RunsWords) {
  const time = formatClock(item.started_at, clock.zone);
  if (dayDistance(item.started_at, clock.now, clock.zone) === "today") {
    return time;
  }
  const day = formatInstantDay(item.started_at, clock.zone);
  return fillTemplate(words.time.earlier, { day, time });
}

function filesOf(item: RunListItem, words: RunsWords): RowView["files"] {
  const { partial } = item;
  if (!partial) {
    const text = pluralTemplate(words.files, item.file_count);
    return { text, tip: null, partial: false };
  }
  const { files_loaded: loaded, files_expected: expected } = partial;
  return {
    text: fillTemplate(words.partialFiles, { loaded, expected }),
    tip: pluralTemplate(words.partialTip, expected - loaded),
    partial: true,
  };
}

function figure(
  value: string | null,
  missing: { text: string } | null,
  column: string,
  words: RunsWords,
): FigureView {
  if (value !== null) return { text: value, name: null, reason: "" };
  const reason = missing?.text ?? "";
  const named = fillTemplate(words.dashName, { column, reason: lower(reason) });
  return { text: null, name: named.trim(), reason };
}

function stateOf(item: RunListItem, clock: ZoneClock, words: RunsWords) {
  const look = stateLook(item.state);
  const word = words.pills[look.key];
  const since = item.superseded_by_started_at;
  const date = since ? formatInstantDay(since, clock.zone) : null;
  const tip = date ? fillTemplate(words.pills.replacedTip, { date }) : null;
  return { ...look, word, tip: look.key === "replaced" ? tip : null };
}

export function rowOf(
  item: RunListItem,
  workspaceId: string,
  clock: ZoneClock,
  words: RunsWords,
): RowView {
  const place = endsAtResults(item.state)
    ? "analyses.results"
    : "analyses.progress";
  const { health_score: score, issue_counts: counts } = item;
  const health =
    score === null ? null : fillTemplate(words.healthValue, { score });
  return {
    id: item.id,
    href: hrefFor(place, { workspaceId, runId: item.id }),
    label: runLabel(item, words.labels),
    scope: scopeLine(item.scope, words.scope),
    trigger: words.triggers[item.trigger],
    time: timeOf(item, clock, words),
    files: filesOf(item, words),
    health: figure(health, item.health_missing, words.columns.health, words),
    issues: {
      ...figure(
        counts ? String(counts.all) : null,
        item.issues_missing,
        words.columns.issues,
        words,
      ),
      counts,
    },
    state: stateOf(item, clock, words),
  };
}
// One run's row for E1 (E1 §4, §8): label, scope, how it started and when, files, figures or dashes with their reasons, and the pill.
