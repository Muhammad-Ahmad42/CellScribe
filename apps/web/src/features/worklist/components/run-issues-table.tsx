"use client";

import { type ReactNode, useId, useState } from "react";

import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";
import { useCan } from "@/lib/session";
import { mergeClasses } from "@/lib/styling/variants";

import { useMoreFailure } from "../hooks/use-more-failure";
import {
  type RunIssuesView,
  useRunIssuesView,
} from "../hooks/use-run-issues-view";
import { fillWords } from "../lib/format-figures";
import type { CauseFeedbackWords } from "../lib/cause-feedback-words";
import type { PartWords, RunIssuesWords } from "../lib/worklist-words";
import { CauseFeedback } from "./cause-feedback";
import type { CauseFeedbackRequest } from "./cause-feedback-dialog";
import { RunIssuesBody } from "./run-issues-body";
import { RunIssuesSkeleton } from "./run-issues-skeleton";
import { RunIssuesToolbar } from "./run-issues-toolbar";

export type RunIssuesTableProps = {
  workspaceId: string;
  runId: string;
  words: RunIssuesWords;
  reportAction?: ReactNode;
  causeWords?: PartWords<CauseFeedbackWords>;
  className?: string;
};

function announcement(view: RunIssuesView, words: RunIssuesWords): string {
  const { page, severity } = view;
  if (view.full) {
    return fillWords(words.own.allShown, { count: view.rows.length });
  }
  if (!page || !severity || !view.ready) return "";
  return fillWords(words.own.filtered, {
    count: page.counts[severity],
    severity: words.shared.severity[severity].toLocaleLowerCase(),
  });
}

export function RunIssuesTable(props: RunIssuesTableProps) {
  const { workspaceId, runId, words, reportAction, className } = props;
  const { causeWords } = props;
  const [feedback, setFeedback] = useState<CauseFeedbackRequest | null>(null);
  const allowed = useCan("issues.read");
  const view = useRunIssuesView(workspaceId, runId, allowed);
  const titleId = useId();
  const { resource, retry } = view.top;
  useMoreFailure(view.moreError, words, view.toggle);
  if (!allowed || resource.error?.kind === "permission") return null;
  const { page } = view;
  if (!page && resource.status === "error") {
    return (
      <PartError
        className={className}
        title={words.own.error}
        error={resource.error}
        access={words.states}
        onRetry={retry}
      />
    );
  }
  if (!page) return <RunIssuesSkeleton className={className} />;
  return (
    <Card
      asChild
      padding="none"
      className={mergeClasses("flex flex-col overflow-hidden", className)}
    >
      <section aria-labelledby={titleId}>
        <RunIssuesToolbar
          titleId={titleId}
          page={page}
          severity={view.severity}
          words={words}
          onSeverity={view.choose}
          onClearGroup={view.clearGroup}
        />
        <RunIssuesBody
          workspaceId={workspaceId}
          view={view}
          page={page}
          titleId={titleId}
          words={words}
          reportAction={reportAction}
          onCause={
            causeWords
              ? (row) =>
                  setFeedback({
                    issueId: row.id,
                    causeCode: row.likely_cause?.code ?? null,
                    form: "check",
                  })
              : undefined
          }
        />
        {causeWords ? (
          <CauseFeedback
            workspaceId={workspaceId}
            request={feedback}
            words={causeWords}
            onClose={() => setFeedback(null)}
          />
        ) : null}
        <p role="status" className="sr-only">
          {announcement(view, words)}
        </p>
      </section>
    </Card>
  );
}
// E6's issues (E6 §4 to §8; P155): its own read; the toolbar and live region stay while a filter reloads the rows.
