import { fillTemplate, formatCount, formatShortDay } from "@/lib/format";

import type { Operations } from "../schemas/operations-schema";
import { latestScore, ofTotal, rangeText } from "./operations-figures";
import type { OperationsWords } from "./operations-words";

export type PartState = {
  status: "ok" | "unavailable";
  trace_id: string | null;
};

export type StatSpec = {
  key: "emails" | "replies" | "reports" | "health";
  part: PartState;
  label: string;
  figure: string;
  hidden?: string;
  line: string;
  trend?: readonly (number | null)[];
  edge?: "warning";
};

function repliesSpec(view: Operations, words: OperationsWords): StatSpec {
  const { cards } = words;
  const value = view.replies.value;
  const base = {
    key: "replies" as const,
    part: view.replies,
    label: cards.sentOwn,
  };
  if (!value?.total) {
    return { ...base, figure: "0", line: cards.noEmails };
  }
  return {
    ...base,
    figure: ofTotal(words, value.sent_on_its_own, value.total),
    hidden: cards.repliesHidden,
    line: cards.replies,
  };
}

function reportsSpec(view: Operations, words: OperationsWords): StatSpec {
  const { cards } = words;
  const value = view.reports.value;
  return {
    key: "reports",
    part: view.reports,
    label: cards.reports,
    figure: ofTotal(words, value?.on_time ?? 0, value?.total ?? 0),
    line: value?.late
      ? fillTemplate(cards.late, { n: value.late })
      : cards.noneLate,
    edge: value?.late ? "warning" : undefined,
  };
}

function healthSpec(view: Operations, words: OperationsWords): StatSpec {
  const days = view.data_health.value ?? [];
  const latest = latestScore(days);
  return {
    key: "health",
    part: view.data_health,
    label: words.cards.health,
    figure: latest?.score === undefined ? words.dash : String(latest.score),
    line: latest ? formatShortDay(latest.day) : words.dash,
    trend: days.map((each) => each.score),
  };
}

export function statSpecs(
  view: Operations,
  words: OperationsWords,
): StatSpec[] {
  const total = view.emails.value?.total ?? 0;
  return [
    {
      key: "emails",
      part: view.emails,
      label: words.cards.emails,
      figure: formatCount(total),
      line: total ? rangeText(view, words) : words.cards.noEmails,
    },
    repliesSpec(view, words),
    reportsSpec(view, words),
    healthSpec(view, words),
  ];
}
// H3's four stat cards as figures and lines (H3 §8): "99", "60 of 73", "13 of 14" and the latest score, with their parts' status.
