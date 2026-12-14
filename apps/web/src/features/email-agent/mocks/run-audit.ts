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

const KINDS: Readonly<Record<string, AuditEntry["kind"]>> = {
  classifying: "rules_and_models",
  checking: "rules_and_models",
  drafting: "prompt_and_output",
  approval: "approval",
};

const FIRST_SEQ = 4100;
const AGENT_LABEL = "Email agent";

const idOf = (run: AgentRun, index: number) =>
  `019a8d24-5e6f-7a7b-8c8d-${run.id.slice(-8)}${index.toString(16).padStart(4, "0")}`;

const entryOf = (
  run: AgentRun,
  index: number,
  at: string,
  label: string,
  kind: AuditEntry["kind"],
): AuditEntry => ({
  id: idOf(run, index),
  at,
  label,
  seq: FIRST_SEQ + index,
  actor: { kind: "agent", id: run.id, label: AGENT_LABEL, team_label: null },
  kind,
  target: null,
});

export function auditOf(run: AgentRun): AuditEntryPage {
  const entries: AuditEntry[] = [];
  if (run.attempt > 1) {
    entries.push(
      entryOf(
        run,
        0,
        run.started_at,
        `Run again from the start, attempt ${run.attempt}`,
        "step",
      ),
    );
  }
  run.steps.forEach((step, index) => {
    const label = LABELS[step.key]?.(run);
    const at = step.finished_at;
    const reached = step.state === "done" || step.state === "stopped";
    if (label && at && reached) {
      entries.push(
        entryOf(run, index + 1, at, label, KINDS[step.key] ?? "step"),
      );
    }
  });
  const newest = entries.reverse();
  return {
    data: newest.slice(0, PAGE),
    total: newest.length,
    next_cursor: null,
    actor_label: AGENT_LABEL,
  };
}
// Mock only: an agent run's audit entries, one for each step it reached, newest first, five to a page.
