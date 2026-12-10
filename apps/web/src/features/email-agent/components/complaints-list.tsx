"use client";

import { useId } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { PageHeader } from "@/components/layout/page-header";
import { ScrollList } from "@/components/ui/scroll-list";
import { Skeleton } from "@/components/ui/skeleton";
import { fillTemplate, zoneOffset } from "@/lib/format";
import { useZoneClock } from "@/lib/reads";
import { useMe } from "@/lib/session";

import { useMoreFailureToast } from "../hooks/use-more-failure-toast";
import type { useComplaints } from "../hooks/use-complaints";
import type { ComplaintWords } from "../lib/complaints-words";
import { ComplaintRulesCard } from "./complaint-rules-card";
import { ComplaintRulesSkeleton } from "./complaint-rules-skeleton";
import { ComplaintsListBody } from "./complaints-list-body";

export type ComplaintsListProps = {
  workspaceId: string;
  words: ComplaintWords;
  access: AccessWords;
  list: ReturnType<typeof useComplaints>;
};

export function ComplaintsList(props: ComplaintsListProps) {
  const { workspaceId, words, access, list } = props;
  const { resource, more } = list;
  const headingId = useId();
  const clock = useZoneClock(workspaceId);
  const userId = useMe()?.user.id ?? null;
  const data = resource.data;
  useMoreFailureToast(more.error, {
    message: words.moreFailed,
    retryLabel: access.retry,
    onRetry: list.showMore,
  });
  const line = data ? words.line[data.scope] : null;
  const hint = fillTemplate(words.hint, {
    zone: clock.zone,
    offset: zoneOffset(clock.zone, clock.now),
  });
  return (
    <>
      <PageHeader
        title={words.title}
        description={
          line ?? <Skeleton className="h-3 w-1/2 max-tablet:w-full" />
        }
      />
      <div className="flex flex-wrap items-start gap-page-region">
        <section
          aria-labelledby={headingId}
          className="flex min-w-0 grow-2 basis-detail-main flex-col gap-3"
        >
          <div className="flex flex-wrap items-end justify-between gap-x-4">
            <h2 id={headingId} className="text-card-heading">
              {fillTemplate(words.heading, { total: data?.total ?? 0 })}
            </h2>
            <span className="text-meta text-text-muted">{hint}</span>
          </div>
          <ScrollList label={words.title}>
            <ComplaintsListBody
              {...{ words, access, workspaceId, resource, more }}
              zone={clock.zone}
              now={clock.now}
              userId={userId}
              onRetry={list.retry}
              onMore={list.showMore}
            />
          </ScrollList>
        </section>
        {data ? (
          <ComplaintRulesCard words={words} approver={data.approverLabel} />
        ) : (
          <ComplaintRulesSkeleton />
        )}
      </div>
    </>
  );
}
// F8's list (F8 §4.1): the plain header, the cards with their count and the time zone, and the side card of how complaints are handled.
