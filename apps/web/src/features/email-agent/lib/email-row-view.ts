import {
  dayDistance,
  displayName,
  fillTemplate,
  formatClock,
  formatInstantDay,
  pluralTemplate,
  type ZoneClock,
} from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { EmailListItem } from "../schemas/emails-schema";
import { type DetailView, detailOf } from "./email-detail-text";
import { type EmailStateLook, emailStateLook } from "./email-state-look";
import type { EmailsWords } from "./emails-words";

export type EmailRowView = {
  id: string;
  href: string;
  time: string;
  sender: { name: string; address: string; full: string };
  subject: { text: string; label: string };
  type: string;
  confidence: { text: string | null; reason: string };
  files: { text: string; none: boolean };
  state: EmailStateLook & { word: string; key: EmailListItem["state"] };
  detail: DetailView;
};

function timeOf(at: string, clock: ZoneClock, words: EmailsWords) {
  const time = formatClock(at, clock.zone);
  if (dayDistance(at, clock.now, clock.zone) === "today") return time;
  const day = formatInstantDay(at, clock.zone);
  return fillTemplate(words.time.earlier, { day, time });
}

function confidenceOf(item: EmailListItem, words: EmailsWords) {
  const { confidence, unclassified_reason: why } = item;
  if (confidence) {
    const { word, pct } = confidence;
    return {
      text: fillTemplate(words.confidence.value, { word, pct }),
      reason: "",
    };
  }
  return { text: null, reason: words.confidence[why ?? "not_yet"] };
}

export function rowOf(
  item: EmailListItem,
  workspaceId: string,
  clock: ZoneClock,
  words: EmailsWords,
): EmailRowView {
  const { sender } = item;
  const address = displayName(sender.address);
  const name = sender.name ? displayName(sender.name) : address;
  const subject = displayName(item.subject) || words.unnamed;
  const count = item.attachment_count;
  return {
    id: item.id,
    href: hrefFor("emailAgent.emailRun", { workspaceId, emailId: item.id }),
    time: timeOf(item.received_at, clock, words),
    sender: {
      name,
      address,
      full: fillTemplate(words.from, { name, address }),
    },
    subject: {
      text: subject,
      label: fillTemplate(words.subject.open, { subject }),
    },
    type: words.types[item.email_type],
    confidence: confidenceOf(item, words),
    files: {
      text: count === 0 ? words.none : pluralTemplate(words.files, count),
      none: count === 0,
    },
    state: {
      ...emailStateLook(item.state),
      word: words.states[item.state],
      key: item.state,
    },
    detail: detailOf(item, clock, words),
  };
}
// One email's row for F2 (F2 §4, §8): time in the workspace zone, sender, subject, type, confidence or dash, files, state and detail.
