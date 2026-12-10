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

import type { SentReply } from "../schemas/sent-reply-schema";
import type { SentWords } from "./sent-replies-words";

const SHOWN_RECIPIENTS = 2;

export type SentRowView = {
  id: string;
  href: string;
  runHref: string;
  subject: string;
  kind: string;
  thread: string | null;
  to: { text: string; full: string; sub: string | null; truncated: boolean };
  release: { key: SentReply["release"]; word: string };
  approver: string | null;
  sent: { at: string; text: string };
  runName: string;
};

function sentText(at: string, clock: ZoneClock, words: SentWords): string {
  const time = formatClock(at, clock.zone);
  if (dayDistance(at, clock.now, clock.zone) === "today") return time;
  const day = formatInstantDay(at, clock.zone);
  return fillTemplate(words.sentAt, { day, time });
}

function recipientsOf(item: SentReply, words: SentWords): SentRowView["to"] {
  const labels = item.recipients.map(({ label }) => displayName(label));
  const extra = labels.length - SHOWN_RECIPIENTS;
  const more = fillTemplate(words.row.more, { count: extra });
  const shown = labels.slice(0, SHOWN_RECIPIENTS).join(", ");
  const [only] = item.recipients;
  const sub =
    item.recipients.length === 1 && only?.kind === "list"
      ? pluralTemplate(words.row.people, only.count)
      : null;
  return {
    text: extra > 0 ? `${shown} ${more}` : shown,
    full: labels.join(", "),
    sub,
    truncated: extra > 0,
  };
}

export function sentRowOf(
  item: SentReply,
  ctx: {
    workspaceId: string;
    clock: ZoneClock;
    words: SentWords;
    userId: string | null;
  },
): SentRowView {
  const { workspaceId, clock, words, userId } = ctx;
  const subject = displayName(item.subject) || words.unnamed;
  const thread = displayName(item.thread_subject);
  const { approver } = item;
  return {
    id: item.id,
    href: hrefFor(
      "emailAgent.reply",
      { workspaceId, replyId: item.id },
      { from: "sent-replies" },
    ),
    runHref: hrefFor("emailAgent.emailRun", {
      workspaceId,
      emailId: item.email_id,
    }),
    subject,
    kind: words.kinds[item.kind],
    thread: thread ? fillTemplate(words.row.thread, { thread }) : null,
    to: recipientsOf(item, words),
    release: { key: item.release, word: words.released[item.release] },
    approver: approver
      ? approver.id === userId
        ? words.you
        : displayName(approver.name)
      : null,
    sent: { at: item.sent_at, text: sentText(item.sent_at, clock, words) },
    runName: fillTemplate(words.row.runFor, { subject }),
  };
}
// One sent reply's row for F6 (F6 §4, §8): subject, kind, thread, recipients, release, approver and the time in the workspace zone.
