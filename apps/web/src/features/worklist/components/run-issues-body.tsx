import type { ReactNode } from "react";

import { PartError } from "@/components/feedback/part-error";

import type { RunIssuesView } from "../hooks/use-run-issues-view";
import type { IssuePage, IssueRow } from "../lib/worklist-types";
import type { RunIssuesWords } from "../lib/worklist-words";
import { RunIssueCard } from "./run-issue-card";
import { RunIssuesEmpty } from "./run-issues-empty";
import { RunIssuesFooter } from "./run-issues-footer";
import { RunIssuesGrid } from "./run-issues-grid";
import { RunIssuesRows } from "./run-issues-rows";

type RunIssuesBodyProps = {
  workspaceId: string;
  view: RunIssuesView;
  page: IssuePage;
  titleId: string;
  words: RunIssuesWords;
  reportAction?: ReactNode;
  onCause?: (row: IssueRow) => void;
};

export function RunIssuesBody(props: RunIssuesBodyProps) {
  const { workspaceId, view, page, titleId, words, reportAction } = props;
  const { onCause } = props;
  const { resource, retry } = view.top;
  if (resource.status === "error") {
    return (
      <PartError
        className="m-4 mt-0"
        title={words.own.error}
        error={resource.error}
        access={words.states}
        onRetry={retry}
      />
    );
  }
  if (!view.ready) return <RunIssuesRows />;
  if (resource.status === "empty") {
    return (
      <RunIssuesEmpty
        page={page}
        severity={view.severity}
        words={words}
        reportAction={reportAction}
        onClear={view.clearAll}
      />
    );
  }
  const { severity, rows } = view;
  return (
    <>
      <RunIssuesGrid
        workspaceId={workspaceId}
        rows={rows}
        words={words}
        labelledBy={titleId}
        onCause={onCause}
      />
      <ul className="flex flex-col gap-2 px-4 pb-4 tablet:hidden">
        {rows.map((row) => (
          <li key={row.id}>
            <RunIssueCard workspaceId={workspaceId} row={row} words={words} />
          </li>
        ))}
      </ul>
      <RunIssuesFooter
        shown={rows.length}
        total={severity ? page.counts[severity] : page.counts.all}
        expanded={view.expanded}
        loading={view.loadingMore}
        words={words}
        onToggle={view.toggle}
      />
    </>
  );
}
// E6's issues under their toolbar (E6 §8): the rows and footer, the rows still loading, an empty filter or run, or the error.
