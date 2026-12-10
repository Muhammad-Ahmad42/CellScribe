"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import type { Ref } from "react";
import { useCan } from "@/lib/session";

import { useRunAudit } from "../hooks/use-run-reads";
import { analysisLink } from "../lib/run-analysis";
import { decidedByYou } from "../lib/run-release";
import { stepViews } from "../lib/run-steps";
import type { RunWords } from "../lib/run-words";
import type { AgentRun } from "../schemas/agent-run-schema";
import { RunAuditCard } from "./run-audit-card";
import { RunStepsCard } from "./run-steps-card";
import { RunSummaryCard } from "./run-summary-card";

type EmailRunAsideProps = {
  run: AgentRun;
  words: RunWords;
  access: AccessWords;
  userId: string | null;
  workspaceId: string;
  zone: string;
  now: number;
  pausedAt: number | null;
  focusRef: Ref<HTMLHeadingElement>;
  onRefresh: () => void;
};

export function EmailRunAside(props: EmailRunAsideProps) {
  const { run, words, access, workspaceId, zone, now } = props;
  const canAudit = useCan("audit.read");
  const audit = useRunAudit(run.id, canAudit);
  const you = decidedByYou(run, props.userId);
  const steps = stepViews(run.steps, { run, words, you });
  const label = analysisLink(run, workspaceId, words)?.label ?? null;
  return (
    <>
      <RunStepsCard
        steps={steps}
        words={words}
        zone={zone}
        pausedAt={props.pausedAt}
        onRefresh={props.onRefresh}
        focusRef={props.focusRef}
      />
      <RunSummaryCard
        run={run}
        words={words}
        analysis={label}
        zone={zone}
        now={now}
      />
      {canAudit ? (
        <RunAuditCard
          view={audit}
          words={words}
          access={access}
          zone={zone}
          workspaceId={workspaceId}
          runId={run.id}
        />
      ) : null}
    </>
  );
}
// F3's aside (F3 §4.1): the Timeline of steps, this run's facts and, with audit.read, the run's audit entries.
