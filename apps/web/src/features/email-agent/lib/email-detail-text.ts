import {
  fillTemplate,
  formatClock,
  type ZoneClock,
  waitingTime,
} from "@/lib/format";

import type { EmailListItem } from "../schemas/emails-schema";
import type { EmailsWords } from "./emails-words";

export type DetailView = { text: string | null; tip: string | null };

const NONE: DetailView = { text: null, tip: null };

function waitingLine(
  detail: EmailListItem["state_detail"],
  c: ZoneClock,
  w: EmailsWords,
) {
  const { waiting } = w;
  const who = detail.waiting_for_you ? waiting.you : detail.approver_label;
  if (!who || !detail.waiting_since) return NONE;
  const { unit, count } = waitingTime(detail.waiting_since, c.now);
  const time = fillTemplate(waiting[unit], { count });
  return { text: fillTemplate(waiting.line, { who, time }), tip: null };
}

function sentLine(
  detail: EmailListItem["state_detail"],
  c: ZoneClock,
  w: EmailsWords,
) {
  if (!detail.at) return NONE;
  const time = formatClock(detail.at, c.zone);
  const { sent } = w;
  const name = detail.approver_label;
  const tip =
    detail.code === "after_approval"
      ? fillTemplate(name ? sent.approvedBy : sent.approved, {
          name: name ?? "",
          time,
        })
      : fillTemplate(sent.own, { time });
  return { text: time, tip };
}

function failedLine(detail: EmailListItem["state_detail"], w: EmailsWords) {
  const { code, step } = detail;
  if (code !== "step_failed") {
    return code && code !== "on_its_own" && code in w.failures
      ? { text: w.failures[code as keyof EmailsWords["failures"]], tip: null }
      : NONE;
  }
  const named = step ? w.steps[step] : w.failures.needs_attention;
  return {
    text: fillTemplate(w.failures.step_failed, { step: named }),
    tip: null,
  };
}

export function detailOf(
  item: EmailListItem,
  clock: ZoneClock,
  words: EmailsWords,
): DetailView {
  const { state_detail: detail } = item;
  switch (item.state) {
    case "processing":
      return { text: detail.step ? words.steps[detail.step] : null, tip: null };
    case "sent":
      return sentLine(detail, clock, words);
    case "waiting":
      return waitingLine(detail, clock, words);
    case "quarantined": {
      const text = detail.hold_reason ? words.holds[detail.hold_reason] : null;
      const name = detail.released_by_name;
      const tip = name ? fillTemplate(words.released, { name }) : null;
      return { text, tip };
    }
    case "failed":
      return failedLine(detail, words);
    case "asked_sender":
      return {
        text: detail.at ? formatClock(detail.at, clock.zone) : null,
        tip: null,
      };
    case "handed_over": {
      const code = detail.code as keyof EmailsWords["handed"] | null;
      return { text: code ? (words.handed[code] ?? null) : null, tip: null };
    }
  }
}
// The detail line after an email's state Pill (F2 §8): the step, the time, who a waiting email waits for, or why it stopped.
