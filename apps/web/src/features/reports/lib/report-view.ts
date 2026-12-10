import {
  circleCheckGlyph,
  circleXGlyph,
  clockGlyph,
  type Glyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import {
  dayDistance,
  fillTemplate,
  formatClock,
  formatInstantDay,
  type ZoneClock,
} from "@/lib/format";

import type { Report } from "../schemas/report-schema";
import type { ReportsWords } from "./reports-words";

export type StatusLine = {
  text: string;
  icon?: Glyph;
  tone: "critical" | "warning" | "muted";
};

export type ReportPill = {
  tone: "success" | "neutral" | "critical";
  icon: Glyph;
  text: string;
};

export function nextSendOf(
  report: Report,
  clock: ZoneClock,
  words: ReportsWords["latest"],
) {
  if (!report.next_due_at) return words.noSchedule;
  const time = formatClock(report.next_due_at, clock.zone);
  const distance = dayDistance(report.next_due_at, clock.now, clock.zone);
  const when =
    distance === "today"
      ? fillTemplate(words.today, { time })
      : distance === "tomorrow"
        ? fillTemplate(words.tomorrow, { time })
        : fillTemplate(words.dated, {
            day: formatInstantDay(report.next_due_at, clock.zone),
            time,
          });
  return fillTemplate(words.next, { when });
}

function heldLine(report: Report, zone: string, words: ReportsWords["status"]) {
  const time = report.waiting_since
    ? formatClock(report.waiting_since, zone)
    : "";
  return fillTemplate(words.held, {
    approver: report.approver_label ?? "",
    time,
  });
}

export function statusLines(
  report: Report,
  zone: string,
  words: ReportsWords,
  card: boolean,
): StatusLine[] {
  const { status } = report;
  if (status === "generating")
    return [{ text: words.status.buildingLine, tone: "muted" }];
  if (status === "waiting_for_approval")
    return [{ text: heldLine(report, zone, words.status), tone: "muted" }];
  if (status === "failed") {
    const time = report.failed_at ? formatClock(report.failed_at, zone) : "";
    const template = card ? words.status.failedShort : words.status.failed;
    return [
      {
        text: fillTemplate(template, { time }),
        icon: circleXGlyph,
        tone: "critical",
      },
    ];
  }
  if (status === "built")
    return card ? [] : [{ text: words.card.notSentYet, tone: "muted" }];
  const lines: StatusLine[] = [];
  if (!card)
    lines.push({ text: sentLine(report, zone, words.latest), tone: "muted" });
  if (report.data_changed_after_sending) {
    lines.push({
      text: words.status.dataChanged,
      icon: triangleAlertGlyph,
      tone: "warning",
    });
  }
  return lines;
}

function sentLine(report: Report, zone: string, words: ReportsWords["latest"]) {
  const time = report.sent_at ? formatClock(report.sent_at, zone) : "";
  const list = report.recipient_list?.name;
  return list
    ? fillTemplate(words.sent, { time, list })
    : fillTemplate(words.sentNoList, { time });
}

export function cardPill(
  report: Report,
  zone: string,
  words: ReportsWords,
): ReportPill {
  const { status } = report;
  if (status === "sent" && report.sent_at) {
    const text = fillTemplate(words.card.sentPill, {
      time: formatClock(report.sent_at, zone),
    });
    return { tone: "success", icon: circleCheckGlyph, text };
  }
  if (status === "failed")
    return {
      tone: "critical",
      icon: circleXGlyph,
      text: words.card.notSentPill,
    };
  if (status === "waiting_for_approval")
    return { tone: "neutral", icon: clockGlyph, text: words.card.waitingPill };
  if (status === "generating")
    return { tone: "neutral", icon: clockGlyph, text: words.status.building };
  return { tone: "neutral", icon: clockGlyph, text: words.card.notSentYet };
}
// What the report cards show (D1 §8, E6 §8): the next send, the sending state's lines and the pill, all in the workspace's zone.
