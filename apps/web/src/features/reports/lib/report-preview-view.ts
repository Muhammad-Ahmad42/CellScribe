import {
  circleCheckGlyph,
  circleXGlyph,
  clockGlyph,
  type Glyph,
} from "@/components/ui/icons";
import {
  dayDistance,
  fillTemplate,
  formatClock,
  formatDayWithYear,
  formatInstantDay,
  formatShortDay,
  pluralTemplate,
  type ZoneClock,
} from "@/lib/format";

import type { ReportRead } from "../schemas/report-schema";
import type { PreviewWords } from "./report-preview-words";

export type PreviewPill = {
  tone: "success" | "neutral" | "critical";
  icon: Glyph;
  text: string;
};

export type PreviewStage = "generating" | "buildFailed" | "built";

export function stageOf(report: ReportRead): PreviewStage {
  if (report.status === "generating") return "generating";
  if (report.status === "failed" && report.failure?.stage === "build") {
    return "buildFailed";
  }
  return "built";
}

function periodText(report: ReportRead, words: PreviewWords) {
  const { from, to } = report.period;
  if (from === to) return formatDayWithYear(from);
  return fillTemplate(words.meta.range, {
    from: formatShortDay(from),
    to: formatDayWithYear(to),
  });
}

function scopeText(report: ReportRead, words: PreviewWords) {
  const { scope } = report;
  if (scope.kind === "all") return words.meta.allCells;
  if (scope.kind === "list") {
    return pluralTemplate(words.meta.cells, scope.cell_count);
  }
  return scope.groups.map((group) => group.name).join(", ");
}

function builtText(report: ReportRead, clock: ZoneClock, words: PreviewWords) {
  if (!report.built_at) return null;
  const time = formatClock(report.built_at, clock.zone);
  if (dayDistance(report.built_at, clock.now, clock.zone) === "today") {
    return fillTemplate(words.meta.built, { time });
  }
  const day = formatInstantDay(report.built_at, clock.zone);
  return fillTemplate(words.meta.builtOn, { day, time });
}

export function metaOf(
  report: ReportRead,
  clock: ZoneClock,
  words: PreviewWords,
): string {
  const list = report.recipient_list?.name;
  const parts = [
    words.kinds[report.kind],
    periodText(report, words),
    scopeText(report, words),
    builtText(report, clock, words),
    list ? fillTemplate(words.meta.toList, { list }) : words.meta.noRecipients,
  ];
  return parts.filter(Boolean).join(" · ");
}

export function pillOf(
  report: ReportRead,
  zone: string,
  words: PreviewWords,
): PreviewPill {
  const { pills } = words;
  const { status, approval } = report;
  if (status === "generating")
    return pill("neutral", clockGlyph, pills.generating);
  if (status === "failed") {
    const build = report.failure?.stage === "build";
    return pill(
      "critical",
      circleXGlyph,
      build ? pills.buildFailed : pills.notSent,
    );
  }
  if (status === "waiting_for_approval") {
    return pill("neutral", clockGlyph, pills.waiting);
  }
  if (status === "sent" && report.sent_at) {
    const time = formatClock(report.sent_at, zone);
    return pill(
      "success",
      circleCheckGlyph,
      fillTemplate(pills.sent, { time }),
    );
  }
  if (approval?.decision === "rejected") {
    return pill("neutral", circleXGlyph, pills.rejected);
  }
  if (approval?.status === "expired") {
    return pill("neutral", clockGlyph, pills.expired);
  }
  if (!report.recipient_list) {
    return pill("success", circleCheckGlyph, pills.ready);
  }
  return pill("neutral", clockGlyph, pills.notSentYet);
}

function pill(tone: PreviewPill["tone"], icon: Glyph, text: string) {
  return { tone, icon, text };
}
// What G2's header shows of a report (G2 §4.1, §8): the stage that decides its parts, the meta line, and the pill beside the title.
