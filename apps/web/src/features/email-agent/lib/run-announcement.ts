import { fillTemplate } from "@/lib/format";

import type { AgentRun } from "../schemas/agent-run-schema";
import type { RunWords } from "./run-words";

type Words = RunWords["announce"];

function decidedByOther(
  before: AgentRun,
  after: AgentRun,
  userId: string | null,
) {
  const approval = after.release?.approval;
  const settled = before.release?.approval?.status === "pending";
  if (!approval || !settled || approval.status !== "decided") return null;
  return approval.decided_by?.id === userId ? null : approval.decided_by;
}

function stepAnnouncement(before: AgentRun, after: AgentRun, words: RunWords) {
  const names = words.steps.names;
  const finished = after.steps.filter((step, index) => {
    const was = before.steps[index];
    return was?.state === "running" && step.state === "done";
  });
  const last = finished.at(-1);
  if (!last) return null;
  const next = after.steps.find((step) => step.state === "running");
  const step = names[last.key];
  if (!next) return fillTemplate(words.announce.stepDoneLast, { step });
  return fillTemplate(words.announce.stepDone, { step, next: names[next.key] });
}

export function runAnnouncement(
  before: AgentRun,
  after: AgentRun,
  userId: string | null,
  words: RunWords,
): string | null {
  const announce: Words = words.announce;
  if (after.attempt > before.attempt) return announce.rerun;
  const decider = decidedByOther(before, after, userId);
  if (decider) {
    const rejected = after.release?.approval?.decision === "rejected";
    const template = rejected ? announce.rejected : announce.approved;
    return fillTemplate(template, { name: decider.name });
  }
  if (before.delivery.status !== "sent" && after.delivery.status === "sent") {
    return announce.sent;
  }
  return stepAnnouncement(before, after, words);
}
// What F3's one polite live region says when the run changes (F3 §12): a step done, the reply sent, a new attempt, or another's decision.
