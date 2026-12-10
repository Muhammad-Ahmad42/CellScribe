"use client";

import { useState } from "react";

import type { RejectWords } from "@/lib/approvals";
import type { WriteOutcome } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import { useStacked } from "../hooks/use-stacked";
import { failureLine } from "../lib/failure-line";
import type { IssueWords } from "../lib/issue-words";
import type { Issue } from "../lib/worklist-types";
import { EvidenceCard } from "./evidence-card";
import { GoToNote } from "./go-to-note";
import { IssueBanners } from "./issue-banners";
import { IssueHeader } from "./issue-header";
import { IssueImpactCard } from "./issue-impact-card";
import { IssueNotePanel } from "./issue-note-panel";
import { IssueTrendCard } from "./issue-trend-card";
import { LikelyCausesCard } from "./likely-causes-card";
import { SignatureCard } from "./signature-card";

type IssueBodyProps = {
  workspaceId: string;
  issue: Issue;
  zone: string;
  words: IssueWords;
  rejectWords: RejectWords;
  announce: (line: string) => void;
  onAccept: (code: string) => Promise<WriteOutcome<Issue>>;
  onFigure: (factId: string) => void;
  onReject: (code: string) => void;
};

export function IssueBody(props: IssueBodyProps) {
  const { workspaceId, issue, zone, words, announce, onFigure } = props;
  const [grain, setGrain] = useState<"day" | "hour">("day");
  const { row, stacked } = useStacked();
  const { show } = useToast();
  const accept = async (code: string): Promise<void> => {
    const outcome = await props.onAccept(code);
    if (outcome.ok) return announce(words.own.causeAccepted);
    show({
      tone: "alert",
      message: failureLine(words.own.labelFailed, outcome.error, words.states),
      action: { label: words.states.retry, onAct: () => void accept(code) },
    });
  };
  return (
    <>
      <IssueHeader
        workspaceId={workspaceId}
        issue={issue}
        zone={zone}
        words={words}
      />
      <IssueBanners
        workspaceId={workspaceId}
        issue={issue}
        zone={zone}
        words={words}
      />
      {stacked && issue.note_id ? <GoToNote words={words} /> : null}
      <div ref={row} className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 grow-2 basis-detail-main flex-col gap-4">
          <IssueTrendCard
            workspaceId={workspaceId}
            issue={issue}
            grain={grain}
            onGrain={setGrain}
            words={words}
          />
          <IssueImpactCard issue={issue} words={words} />
          <LikelyCausesCard
            workspaceId={workspaceId}
            issue={issue}
            words={words}
            onAccept={(code) => void accept(code)}
            onReject={props.onReject}
          />
          {issue.causes.length && issue.evidence.length ? (
            <EvidenceCard
              evidence={issue.evidence}
              words={words}
              onSource={onFigure}
            />
          ) : null}
          {issue.causes.length && issue.signature ? (
            <SignatureCard
              workspaceId={workspaceId}
              signature={issue.signature}
              day={issue.day}
              words={words}
            />
          ) : null}
        </div>
        <aside
          aria-label={words.own.note}
          className="flex min-w-0 grow basis-detail-side flex-col gap-4 wide:max-w-detail-side-wide"
        >
          <IssueNotePanel
            workspaceId={workspaceId}
            issue={issue}
            zone={zone}
            words={words}
            rejectWords={props.rejectWords}
            announce={announce}
            onFigure={onFigure}
          />
        </aside>
      </div>
    </>
  );
}
// D4's body (D4 §4.1): the header and banners, then the main column of cards beside the note's aside, wrapping as §10 says.
