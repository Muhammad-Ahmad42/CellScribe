import { fillTemplate, inSentence } from "@/lib/format";

import type { AgentRun } from "../schemas/agent-run-schema";
import type { RunWords } from "./run-words";
import { plainLine, type TimedLine, timedLine } from "./timed-line";

type Words = RunWords["release"];

export function decidedByYou(run: AgentRun, userId: string | null): boolean {
  const decider = run.release?.approval?.decided_by?.id;
  return userId !== null && decider === userId;
}

export function approvalValue(
  run: AgentRun,
  words: Words,
  you: boolean,
): TimedLine {
  const approval = run.release?.approval;
  if (!approval) return plainLine(words.notNeeded);
  const name = approval.decided_by?.name ?? "";
  if (approval.status === "pending") {
    if (approval.waiting_for_you) {
      return timedLine(words.waitingYou, approval.requested_at);
    }
    const approver = inSentence(approval.approver_label);
    return timedLine(words.waitingFor, approval.requested_at, { approver });
  }
  if (approval.status === "expired") return plainLine(words.expired);
  if (approval.decision === "rejected") {
    const text = you
      ? words.rejectedYou
      : fillTemplate(words.rejected, { name });
    return plainLine(text);
  }
  return plainLine(
    you ? words.approvedYou : fillTemplate(words.approved, { name }),
  );
}

export function deliveryValue(run: AgentRun, words: Words): TimedLine {
  const { delivery } = run;
  if (delivery.status === "sent" && delivery.sent_at) {
    const template = delivery.kind === "question" ? words.question : words.sent;
    return timedLine(template, delivery.sent_at);
  }
  if (delivery.status === "sending") return plainLine(words.sending);
  if (delivery.status === "failed") {
    const text = fillTemplate(words.failed, { attempts: delivery.attempts });
    return plainLine(text);
  }
  return plainLine(words.notSent);
}
// The approval and delivery values of F3's release card (F3 §8), with their times where they have one.
