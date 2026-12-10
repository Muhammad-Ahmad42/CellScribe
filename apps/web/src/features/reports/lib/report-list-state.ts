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
  formatInstantDay,
  type ZoneClock,
} from "@/lib/format";

import type { Report } from "../schemas/report-schema";
import type { ReportListWords } from "./report-list-words";

type Tone = "neutral" | "success" | "critical";

export type StateView = {
  tone: Tone;
  icon: Glyph;
  word: string;
  tip: string | null;
};

function whenOf(instant: string, clock: ZoneClock, template: string): string {
  const time = formatClock(instant, clock.zone);
  if (dayDistance(instant, clock.now, clock.zone) === "today") return time;
  const day = formatInstantDay(instant, clock.zone);
  return fillTemplate(template, { day, time });
}

const WAITING = { tone: "neutral", icon: clockGlyph } as const;
const REJECTED = { tone: "neutral", icon: circleXGlyph } as const;
const FAILED = { tone: "critical", icon: circleXGlyph } as const;
const DONE = { tone: "success", icon: circleCheckGlyph } as const;

function failedView(item: Report, clock: ZoneClock, words: ReportListWords) {
  const { failure } = item;
  if (failure?.stage === "build") {
    return { ...FAILED, word: words.pills.buildFailed, tip: failure.reason };
  }
  const at = failure?.at ?? item.failed_at;
  const when = at ? whenOf(at, clock, "{day} · {time}") : "";
  const tip = fillTemplate(words.tips.deliveryFailed, { time: when });
  return { ...FAILED, word: words.pills.notSent, tip };
}

function heldView(item: Report, clock: ZoneClock, words: ReportListWords) {
  const since = item.waiting_since ?? item.approval?.requested_at;
  const who = item.approver_label;
  const time = since ? whenOf(since, clock, "{day} · {time}") : "";
  const tip =
    who && since ? fillTemplate(words.tips.waiting, { who, time }) : null;
  return { ...WAITING, word: words.pills.waiting, tip };
}

export function stateView(
  item: Report,
  clock: ZoneClock,
  words: ReportListWords,
): StateView {
  const { pills } = words;
  if (item.approval?.decision === "rejected" && item.status !== "sent") {
    return { ...REJECTED, word: pills.rejected, tip: null };
  }
  if (item.approval?.status === "expired" && item.status !== "sent") {
    return { ...WAITING, word: pills.expired, tip: null };
  }
  if (item.status === "failed") return failedView(item, clock, words);
  if (item.status === "waiting_for_approval") {
    return heldView(item, clock, words);
  }
  if (item.status === "generating") {
    return { ...WAITING, word: pills.generating, tip: null };
  }
  if (item.status === "sent" && item.sent_at) {
    const time = whenOf(item.sent_at, clock, pills.sentEarlier);
    const sent = time.includes("·") ? time : fillTemplate(pills.sent, { time });
    return { ...DONE, word: sent, tip: null };
  }
  if (item.recipient_list) {
    return { ...WAITING, word: pills.notSentYet, tip: null };
  }
  return { ...DONE, word: pills.ready, tip: null };
}
// The pill of each report state (G1 §8): its tone, icon, word and tooltip, from `status`, the approval and the recipients.
