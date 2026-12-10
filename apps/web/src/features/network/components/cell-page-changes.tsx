"use client";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { displayName } from "@/lib/format";

import type { CellPageQueryState } from "../hooks/use-cell-page-query";
import { useCellEvents } from "../hooks/use-cell-page-lists";
import { useMoreAnnounce } from "../hooks/use-more-announce";
import { dayText, fill, periodRange } from "../lib/cell-page-figures";
import type { CellDetail } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";
import { CellPageChangesChart } from "./cell-page-changes-chart";
import { CellPageEventLog } from "./cell-page-event-log";
import { CellPageRowsSkeleton } from "./cell-page-rows-skeleton";
import { CellPageShowMore } from "./cell-page-show-more";

type CellPageChangesProps = {
  workspaceId: string;
  cell: CellDetail;
  query: CellPageQueryState;
  zone: string;
  words: CellPageWords;
  access: PartErrorWords;
  announce: (line: string) => void;
};

export function CellPageChanges(props: CellPageChangesProps) {
  const { workspaceId, cell, query, zone, words, access } = props;
  const own = words.changes;
  const name = displayName(cell.name);
  const range = periodRange(cell.as_of_day ?? cell.last_seen, query.period);
  const list = useCellEvents(workspaceId, cell.id, range, true);
  useMoreAnnounce(list.more, words.more.loaded, props.announce);
  const { resource } = list;
  const events = resource.data?.items ?? [];
  const title = fill(own.title, { cell: name });
  return (
    <Card asChild padding="none" className="flex flex-col overflow-hidden">
      <section aria-label={title}>
        <div className="flex flex-col gap-card-loose px-card-inline pt-card-head-start pb-4">
          <CardHead title={title} className="flex-wrap">
            <span className="text-meta text-text-muted">
              {fill(own.zone, { zone })}
            </span>
          </CardHead>
          <CellPageChangesChart
            {...{ workspaceId, cell, events, zone, words, access }}
            wanted={query}
          />
        </div>
        {resource.status === "error" ? (
          <PartError
            nested
            title={own.error}
            error={resource.error}
            access={access}
            onRetry={list.retry}
          />
        ) : resource.status === "empty" ? (
          <div className="flex flex-col items-start gap-2 px-card-inline pb-4">
            <span className="font-semibold">{own.emptyTitle}</span>
            <span className="text-meta text-text-muted">
              {fill(own.emptyLine, {
                cell: name,
                from: dayText(range.from),
                to: dayText(range.to),
              })}
            </span>
            {query.period === "90" ? null : (
              <Button size="sm" onClick={() => query.setPeriod("90")}>
                {own.show90}
              </Button>
            )}
          </div>
        ) : resource.data ? (
          <>
            <CellPageEventLog
              {...{ workspaceId, events, zone }}
              caption={fill(own.caption, { cell: name })}
              words={own}
            />
            <CellPageShowMore
              more={list.more}
              hasMore={resource.data.nextCursor != null}
              words={words.more}
              onMore={list.showMore}
            />
          </>
        ) : (
          <CellPageRowsSkeleton />
        )}
      </section>
    </Card>
  );
}
// D5's What changed (D5 §4, §8): the KPI chart with markers over the period, then the log of changes, alarms and KPI drops.
