"use client";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { EmptyState } from "@/components/feedback/empty-state";
import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";
import { displayName } from "@/lib/format";

import { useCellIssues } from "../hooks/use-cell-page-lists";
import { useMoreAnnounce } from "../hooks/use-more-announce";
import { dayText, fill } from "../lib/cell-page-figures";
import type { CellDetail } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";
import { CellPageIssueCards } from "./cell-page-issue-cards";
import { CellPageIssueTable } from "./cell-page-issue-table";
import { CellPageRowsSkeleton } from "./cell-page-rows-skeleton";
import { CellPageShowMore } from "./cell-page-show-more";

type CellPageIssuesProps = {
  workspaceId: string;
  cell: CellDetail;
  words: CellPageWords;
  access: PartErrorWords;
  announce: (line: string) => void;
};

export function CellPageIssues(props: CellPageIssuesProps) {
  const { workspaceId, cell, words, access } = props;
  const list = useCellIssues(workspaceId, cell.id, true);
  useMoreAnnounce(list.more, words.more.loaded, props.announce);
  const { resource } = list;
  const name = displayName(cell.name);
  const own = words.issues;
  if (resource.status === "error") {
    return (
      <PartError
        title={own.error}
        error={resource.error}
        access={access}
        onRetry={list.retry}
      />
    );
  }
  if (resource.status === "empty") {
    return (
      <EmptyState
        title={own.emptyTitle}
        description={fill(own.emptyLine, {
          cell: name,
          firstSeen: dayText(cell.first_seen),
        })}
      />
    );
  }
  const items = resource.data?.items;
  return (
    <Card padding="none" className="flex flex-col overflow-hidden">
      {items ? (
        <>
          <div className="max-tablet:hidden">
            <CellPageIssueTable
              workspaceId={workspaceId}
              cell={name}
              issues={items}
              words={words}
            />
          </div>
          <div className="tablet:hidden">
            <CellPageIssueCards
              workspaceId={workspaceId}
              issues={items}
              words={words}
            />
          </div>
          <CellPageShowMore
            more={list.more}
            hasMore={resource.data?.nextCursor != null}
            words={words.more}
            onMore={list.showMore}
          />
        </>
      ) : (
        <CellPageRowsSkeleton />
      )}
    </Card>
  );
}
// D5's Issues and causes (D5 §4, §8): the cell's past issues with verdicts, newest first, as a table or phone cards, 50 at a time.
