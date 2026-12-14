import {
  circleCheckGlyph,
  circlePauseGlyph,
  circleXGlyph,
  clockGlyph,
  type Glyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import type {
  AiSpend,
  DataHealthTrend,
  HealthMailbox,
  HealthQueue,
  ReportArrival,
} from "../schemas/service-health-schema";
import { type Clock, minutesSince } from "./service-health-text";
import type { ServiceHealthWords } from "./service-health-words";

export type PillSpec =
  | { tone: "success" | "warning" | "critical"; icon: Glyph; word: string }
  | { tone: "neutral"; icon: Glyph; word: string }
  | { tone: "outline"; icon?: undefined; word: string };

type Pills = ServiceHealthWords["pills"];

const LONG_WAIT_MINUTES = 10;

export function mailboxPill(mailbox: HealthMailbox, pills: Pills): PillSpec {
  if (mailbox.state === "connected") {
    return { tone: "success", icon: circleCheckGlyph, word: pills.connected };
  }
  if (mailbox.state === "paused") {
    return { tone: "warning", icon: circlePauseGlyph, word: pills.paused };
  }
  return { tone: "critical", icon: circleXGlyph, word: pills.disconnected };
}

export function reportPill(report: ReportArrival, pills: Pills): PillSpec {
  if (report.state === "arrived") {
    return { tone: "success", icon: circleCheckGlyph, word: pills.arrived };
  }
  if (report.state === "late") {
    return { tone: "warning", icon: clockGlyph, word: pills.late };
  }
  if (report.state === "expected") {
    const word = fillTemplate(pills.expected, {
      time: report.alert_after ?? "",
    });
    return { tone: "neutral", icon: clockGlyph, word };
  }
  return { tone: "outline", word: pills.noUsualTime };
}

export function queuePill(
  queue: HealthQueue,
  clock: Clock,
  pills: Pills,
): PillSpec {
  if (queue.failed > 0) {
    return { tone: "critical", icon: circleXGlyph, word: pills.failedJobs };
  }
  const oldest = queue.oldest_waiting_at;
  if (oldest && minutesSince(oldest, clock) > LONG_WAIT_MINUTES) {
    return { tone: "warning", icon: clockGlyph, word: pills.longWait };
  }
  return { tone: "success", icon: circleCheckGlyph, word: pills.healthy };
}

export function spendPill(spend: AiSpend, pills: Pills): PillSpec {
  if (spend.state === "within") {
    return { tone: "success", icon: circleCheckGlyph, word: pills.within };
  }
  if (spend.state === "over") {
    return { tone: "warning", icon: triangleAlertGlyph, word: pills.over };
  }
  if (spend.state === "stopped") {
    return { tone: "critical", icon: circleXGlyph, word: pills.stopped };
  }
  if (spend.state === "not_metered") {
    return { tone: "outline", word: pills.notMetered };
  }
  return { tone: "outline", word: pills.noBudget };
}

export function trendPill(trend: DataHealthTrend, pills: Pills): PillSpec {
  const scored = trend.days.filter((day) => day.score !== null);
  const latest = scored.at(-1)?.score ?? null;
  if (latest !== null && latest < trend.threshold) {
    return { tone: "warning", icon: triangleAlertGlyph, word: pills.below };
  }
  return { tone: "success", icon: circleCheckGlyph, word: pills.above };
}
// J21's card pills (J21 §8): each part's state as an icon and a word, never colour alone.
