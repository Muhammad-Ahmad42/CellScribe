"use client";

import { Divider } from "@/components/ui/divider";
import { useWorkspace } from "@/lib/session";

import { usePreviewIssue } from "../hooks/use-issue-preview";
import type { IssuePreviewWords } from "../lib/issue-preview-words";
import { IssuePreviewActions } from "./issue-preview-actions";
import { IssuePreviewBanners } from "./issue-preview-banners";
import { IssuePreviewEvidence } from "./issue-preview-evidence";
import { IssuePreviewFacts } from "./issue-preview-facts";
import { IssuePreviewFigure } from "./issue-preview-figure";
import { IssuePreviewProblem } from "./issue-preview-problem";
import { IssuePreviewSkeleton } from "./issue-preview-skeleton";

export type IssuePreviewBodyProps = {
  workspaceId: string;
  issueId: string;
  phone: boolean;
  words: IssuePreviewWords;
  onClose: () => void;
};

export function IssuePreviewBody(props: IssuePreviewBodyProps) {
  const { workspaceId, issueId, phone, words, onClose } = props;
  const zone = useWorkspace(workspaceId)?.time_zone ?? "UTC";
  const { resource, retry } = usePreviewIssue(workspaceId, issueId);
  const issue = resource.data;
  if (resource.status === "error" && resource.error) {
    return (
      <IssuePreviewProblem
        error={resource.error}
        words={words}
        onRetry={retry}
        onClose={onClose}
      />
    );
  }
  if (!issue || issue.id !== issueId) return <IssuePreviewSkeleton />;
  return (
    <>
      <IssuePreviewBanners issue={issue} zone={zone} words={words} />
      <IssuePreviewFigure issue={issue} words={words} />
      <IssuePreviewFacts issue={issue} words={words} />
      {issue.not_enough_data ? null : <Divider />}
      <IssuePreviewEvidence issue={issue} words={words} />
      <IssuePreviewActions
        workspaceId={workspaceId}
        issue={issue}
        phone={phone}
        words={words}
      />
    </>
  );
}
// O16's content (O16 §4, §8): its read's loading, error and denied forms, else banners, figure, facts, evidence and actions.
