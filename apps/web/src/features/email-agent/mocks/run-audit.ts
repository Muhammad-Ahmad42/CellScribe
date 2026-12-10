import type { AgentRun } from "../schemas/agent-run-schema";
import type { AuditEntry, AuditEntryPage } from "../schemas/run-audit-schema";

const PAGE = 5;

const LABELS: Readonly<Record<string, (run: AgentRun) => string>> = {
  received: () => "Email received and stored",
  gating: () => "Gate checks passed",
  classifying: () => "Email classified",
  planning: () => "Tools planned",
  drafting: () => "Reply drafted",
  checking: ({ draft }) =>
    `${draft?.number_check.matched ?? 0} of ${draft?.number_check.total ?? 0} figures checked`,
  approval: () => "Approval decided",
  releasing: () => "Release rule applied",
  asking: () => "Question sent to the sender",
  handing_over: () => "Handed to a person",
  sending: ({ delivery }) =>
    `Reply sent to ${delivery.to.map(({ label }) => label).join(", ")}`,
  closed: () => "Audit record sealed",
};

const idOf = (run: AgentRun, index: number) =>
  `019a8d24-5e6f-7a7b-8c8d-${run.id.slice(-8)}${index.toString(16).padStart(4, "0")}`;

export function auditOf(run: AgentRun): AuditEntryPage {
  const entries: AuditEntry[] = [];
  if (run.attempt > 1) {
    entries.push({
      id: idOf(run, 0),
      at: run.started_at,
      label: `Run again from the start, attempt ${run.attempt}`,
    });
  }
  run.steps.forEach((step, index) => {
    const label = LABELS[step.key]?.(run);
    const at = step.finished_at;
    const reached = step.state === "done" || step.state === "stopped";
    if (label && at && reached) {
      entries.push({ id: idOf(run, index + 1), at, label });
    }
  });
  const newest = entries.reverse();
  return {
    data: newest.slice(0, PAGE),
    total: newest.length,
    next_cursor: null,
  };
}
// Mock only: an agent run's audit entries, one for each step it reached, newest first, five to a page.
