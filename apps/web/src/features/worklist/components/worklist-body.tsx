"use client";

import { ErrorState } from "@/components/feedback/error-state";
import { Card } from "@/components/ui/card";

import type { WorklistScreenState } from "../hooks/use-worklist-screen";
import { fillWords } from "../lib/format-figures";
import type { IssuePreviewWords } from "../lib/issue-preview-words";
import type { WorklistPageWords } from "../lib/worklist-page-words";
import { IssuePreview } from "./issue-preview";
import { WorklistEmpty } from "./worklist-empty";
import { WorklistFrame } from "./worklist-frame";
import { WorklistSkeleton } from "./worklist-skeleton";

type WorklistBodyProps = {
  workspaceId: string;
  state: WorklistScreenState;
  words: WorklistPageWords;
  previewWords: IssuePreviewWords;
};

const rowOf = (id: string) =>
  document.querySelector(`[data-row-id="${CSS.escape(id)}"]`);

function causeOf(state: WorklistScreenState, words: WorklistPageWords) {
  const error = state.view.read.resource.error;
  const { cause } = words.states;
  if (error?.retryAfter) {
    return fillWords(cause.rateLimited, { seconds: error.retryAfter });
  }
  return error?.cause === "timeout" ? cause.timeout : cause.server;
}

export function WorklistBody(props: WorklistBodyProps) {
  const { workspaceId, state, words } = props;
  const { view, query } = state;
  const { resource, retry } = view.read;
  const page = view.page;
  if (!page && resource.status === "error") {
    const trace = resource.error?.traceId;
    return (
      <ErrorState
        title={words.own.error}
        description={causeOf(state, words)}
        traceId={
          trace
            ? fillWords(words.states.reference, { traceId: trace })
            : undefined
        }
        retryLabel={words.states.retry}
        onRetry={retry}
      />
    );
  }
  if (!page) {
    return (
      <Card padding="none" aria-busy="true">
        <WorklistSkeleton />
      </Card>
    );
  }
  const { q, signature, group, band, severity, kpi, cause } = query.query;
  const filtered = Boolean(
    q ||
    signature ||
    group ||
    kpi ||
    band.length ||
    severity.length ||
    cause.length,
  );
  return (
    <div className="flex items-start gap-4">
      {page.data.length === 0 ? (
        <div className="min-w-0 flex-1">
          <WorklistEmpty
            workspaceId={workspaceId}
            page={page}
            filtered={filtered}
            words={words}
            onClearFilters={query.clearAll}
          />
        </div>
      ) : (
        <WorklistFrame
          workspaceId={workspaceId}
          page={page}
          state={state}
          words={words}
        />
      )}
      <IssuePreview
        workspaceId={workspaceId}
        words={props.previewWords}
        beside
        returnTo={rowOf}
      />
    </div>
  );
}
// D2's body (D2 §8, §9): the error with Retry, the skeleton, an empty form or the list, with O16 beside it from 1280.
