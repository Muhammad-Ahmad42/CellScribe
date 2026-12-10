import { fillTemplate } from "@/lib/format";

import type { Reply } from "../schemas/reply-schema";
import type { ReplyWords } from "./reply-words";

type Words = ReplyWords["announce"];

function decidedByOther(before: Reply, after: Reply, userId: string | null) {
  const { approval } = after;
  const settled = before.approval?.status === "pending";
  if (!approval || !settled || approval.status !== "decided") return null;
  return approval.decided_by?.id === userId ? null : approval.decided_by;
}

function editedByOther(before: Reply, after: Reply, userId: string | null) {
  const { written_by } = after.draft;
  if (before.version === after.version) return null;
  if (written_by.kind !== "person" || written_by.user_id === userId)
    return null;
  return written_by;
}

const wasSent = (before: Reply, after: Reply) =>
  before.delivery.status === "sending" && after.delivery.status === "sent";

export function replyAnnouncement(
  before: Reply,
  after: Reply,
  userId: string | null,
  words: Words,
): string | null {
  const decider = decidedByOther(before, after, userId);
  if (decider) {
    const rejected = after.approval?.decision === "rejected";
    const template = rejected ? words.rejected : words.approved;
    return fillTemplate(template, { name: decider.name });
  }
  if (wasSent(before, after)) return words.sent;
  const editor = editedByOther(before, after, userId);
  return editor ? fillTemplate(words.edited, { name: editor.name }) : null;
}
// What F5 announces when the reply changes live (F5 §8, §12): someone else's decision or edit, or a send that went out; never one's own.
