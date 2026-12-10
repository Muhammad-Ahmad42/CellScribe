import { fillTemplate, inSentence } from "@/lib/format";

import type { Reply, ReplyStep } from "../schemas/reply-schema";
import type { ReplyWords } from "./reply-words";

type Release = ReplyWords["release"];

function waitingLabel(reply: Reply, words: Release): string {
  const approval = reply.approval;
  if (!approval || approval.waiting_for_you) return words.waitingYou;
  const approver = inSentence(approval.approver_label);
  return fillTemplate(words.waitingFor, { approver });
}

function sendLabel(step: ReplyStep, words: Release): string {
  if (step.state === "current") return words.sending;
  if (step.state === "stopped") return words.notSent;
  return words.send;
}

function byLabel(step: ReplyStep, you: string, template: string): string {
  if (step.by_you) return you;
  return fillTemplate(template, { name: step.by_name ?? "" });
}

export function stepLabel(
  step: ReplyStep,
  reply: Reply,
  words: Release,
): string {
  switch (step.kind) {
    case "drafted":
      return words.drafted;
    case "checked":
      return step.state === "failed" ? words.checkedFailed : words.checked;
    case "edited":
      return byLabel(step, words.editedYou, words.edited);
    case "waiting":
      return waitingLabel(reply, words);
    case "approved":
      return byLabel(step, words.approvedYou, words.approved);
    case "rejected":
      return byLabel(step, words.rejectedYou, words.rejected);
    case "expired":
      return words.expired;
    case "sending":
      return sendLabel(step, words);
    case "sent":
      return words.sent;
    case "send_failed":
      return words.sendFailed;
  }
}

export const stillWaits = (step: ReplyStep) =>
  step.kind === "waiting" && step.state === "current";
// The release timeline's words (F5 §8): each step's title for the person reading, and whether it is the step still waiting.
