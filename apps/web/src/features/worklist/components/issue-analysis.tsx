"use client";

import { parseAsString, useQueryState } from "nuqs";
import { useState } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { PartError } from "@/components/feedback/part-error";
import type { RejectWords } from "@/lib/approvals";
import { useDocumentTitle } from "@/lib/frame";
import { useWorkspace } from "@/lib/session";

import { useIssue } from "../hooks/use-issue";
import type { CauseFeedbackWords } from "../lib/cause-feedback-words";
import { fillWords } from "../lib/format-figures";
import type { IssueWords } from "../lib/issue-words";
import type { PartWords } from "../lib/worklist-words";
import { CauseFeedback } from "./cause-feedback";
import type { CauseFeedbackRequest } from "./cause-feedback-dialog";
import { IssueBody } from "./issue-body";
import { IssueSkeleton } from "./issue-skeleton";

export type IssueAnalysisProps = {
  workspaceId: string;
  issueId: string;
  page: string;
  words: IssueWords;
  rejectWords: RejectWords;
  accessWords: AccessWords;
  causeWords: PartWords<CauseFeedbackWords>;
};

export function IssueAnalysis({
  workspaceId,
  issueId,
  page,
  words,
  rejectWords,
  accessWords,
  causeWords,
}: IssueAnalysisProps) {
  const read = useIssue(workspaceId, issueId);
  const zone = useWorkspace(workspaceId)?.time_zone ?? "UTC";
  const [, setFigure] = useQueryState("figure", parseAsString);
  const [announcement, announce] = useState("");
  const [feedback, setFeedback] = useState<CauseFeedbackRequest | null>(null);
  const { resource } = read;
  const issue = resource.data;
  const names = issue && { cell: issue.cell.name, kpi: issue.kpi.name };
  useDocumentTitle(names && fillWords(words.own.documentTitle, names));
  if (showsInPlace(resource.error)) {
    const { error } = resource;
    return <FailedInPlace {...{ workspaceId, error }} access={accessWords} />;
  }
  if (resource.status === "error") {
    return (
      <>
        <h1 className="sr-only">{page}</h1>
        <PartError
          title={words.own.error}
          error={resource.error}
          access={words.states}
          onRetry={read.retry}
        />
      </>
    );
  }
  if (!issue) return <IssueSkeleton />;
  return (
    <>
      <IssueBody
        workspaceId={workspaceId}
        issue={issue}
        zone={zone}
        words={words}
        rejectWords={rejectWords}
        announce={announce}
        onAccept={read.accept}
        onFigure={(factId) => void setFigure(factId, { history: "push" })}
        onReject={(code) =>
          setFeedback({ issueId, causeCode: code, form: "reject" })
        }
      />
      <CauseFeedback
        workspaceId={workspaceId}
        request={feedback}
        words={causeWords}
        onClose={() => setFeedback(null)}
      />
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </>
  );
}
// D4, Issue analysis (D4 §1 to §13): the issue's own read, A9 or A8 in place, the page's error, its skeleton, and the live region.
