"use client";

import { useState } from "react";

import type { RejectWords } from "@/lib/approvals";

import type { useRunDecision } from "../hooks/use-run-decision";
import type { ReplyWords } from "../lib/reply-words";
import { decidedByYou } from "../lib/run-release";
import type { RunWords } from "../lib/run-words";
import type { AgentRun } from "../schemas/agent-run-schema";
import type { Email } from "../schemas/email-schema";
import { EmailRunMessage } from "./email-run-message";
import { GateChecksCard } from "./gate-checks-card";
import { ReleaseDeliveryCard } from "./release-delivery-card";
import { RunDraftCard } from "./run-draft-card";
import { RunPendingCard } from "./run-pending-card";
import { RunRejectHost } from "./run-reject-host";
import { RunSend } from "./run-send";
import { ToolsRunCard } from "./tools-run-card";
import { TypeFieldsCard } from "./type-fields-card";

type EmailRunMainProps = {
  email: Email;
  run: AgentRun;
  words: RunWords;
  replyWords: ReplyWords;
  reject: RejectWords;
  decision: ReturnType<typeof useRunDecision>;
  userId: string | null;
  workspaceId: string;
  zone: string;
  now: number;
  externalShown: boolean;
  onFigure: (factId: string, trigger: HTMLElement) => void;
  onRejected: () => void;
};

export function EmailRunMain(props: EmailRunMainProps) {
  const { email, run, words, replyWords, decision, zone, workspaceId } = props;
  const [rejecting, setRejecting] = useState<HTMLElement | null>(null);
  const { onRejected } = props;
  const closeReject = (decided: boolean) => {
    const trigger = rejecting;
    setRejecting(null);
    requestAnimationFrame(() => (decided ? onRejected() : trigger?.focus()));
  };
  const waits = run.status === "processing" && !run.draft;
  const timed = { zone, now: props.now };
  return (
    <>
      <EmailRunMessage
        email={email}
        words={words}
        incoming={replyWords.incoming}
        workspaceId={workspaceId}
        {...timed}
      />
      <GateChecksCard email={email} words={words} zone={zone} />
      <TypeFieldsCard run={run} words={words} />
      <ToolsRunCard run={run} words={words} />
      {run.draft ? (
        <RunDraftCard
          run={run}
          words={words}
          replyWords={replyWords}
          userId={props.userId}
          zone={zone}
          workspaceId={workspaceId}
          pending={decision.pending}
          changed={decision.changed}
          onFigure={props.onFigure}
          onApprove={decision.approve}
          onReject={setRejecting}
        />
      ) : waits ? (
        <RunPendingCard
          title={replyWords.draft.title}
          line={words.draft.later}
        />
      ) : null}
      {waits ? (
        <RunPendingCard title={words.release.title} line={words.draft.later} />
      ) : (
        <ReleaseDeliveryCard
          run={run}
          words={words}
          zone={zone}
          you={decidedByYou(run, props.userId)}
          externalShown={props.externalShown}
        />
      )}
      <RunRejectHost
        open={rejecting !== null}
        run={run}
        replyWords={replyWords}
        reject={props.reject}
        source={decision.source}
        onClose={closeReject}
      />
      <RunSend send={decision.send} reject={props.reject} />
    </>
  );
}
// F3's main column (F3 §4.1): the message, gate checks, type, tools, the draft with its actions, release and delivery, and O7.
