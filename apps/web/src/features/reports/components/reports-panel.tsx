"use client";

import { useId } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { Card } from "@/components/ui/card";
import type { ZoneClock } from "@/lib/format";

import { useMoreFailureToast } from "../hooks/use-more-failure-toast";
import type { useReportList } from "../hooks/use-report-list";
import { useReportsAnnouncement } from "../hooks/use-reports-announcement";
import type { useReportsQuery } from "../hooks/use-reports-query";
import type { ReportListWords } from "../lib/report-list-words";
import { rowOf } from "../lib/report-list-view";
import { reportListKey } from "../store/reports-list-store";
import { ReportsBody } from "./reports-body";
import { ReportsToolbar } from "./reports-toolbar";

type ReportsPanelProps = {
  workspaceId: string;
  words: ReportListWords;
  access: AccessWords;
  clock: ZoneClock;
  query: ReturnType<typeof useReportsQuery>;
  reports: ReturnType<typeof useReportList>;
  onCreate: () => void;
};

export function ReportsPanel(props: ReportsPanelProps) {
  const { workspaceId, words, access, clock, query, reports } = props;
  const titleId = useId();
  const { resource, more } = reports;
  const items = resource.data?.items ?? null;
  const key = reportListKey(workspaceId, query.filters);
  const rows = (items ?? []).map((item) =>
    rowOf(item, workspaceId, clock, words),
  );
  const heard = useReportsAnnouncement(items, key, words);
  useMoreFailureToast(more.error, {
    message: words.foot.moreFailed,
    retryLabel: words.foot.retry,
    onRetry: reports.showMore,
  });
  const { view } = query;
  return (
    <Card
      asChild
      padding="none"
      className="flex flex-col overflow-hidden"
      aria-busy={resource.status === "loading" || undefined}
    >
      <section aria-labelledby={titleId}>
        <ReportsToolbar
          titleId={titleId}
          words={words}
          clock={clock}
          state={view.state}
          kinds={view.kind}
          day={view.day}
          filtered={query.filtered}
          onState={query.chooseState}
          onKind={query.toggleKind}
          onDay={query.chooseDay}
          onClear={query.clear}
        />
        <ReportsBody
          {...{ words, access, resource, rows, more }}
          filtered={query.filtered}
          onClear={query.clear}
          onCreate={props.onCreate}
          onRetry={reports.retry}
          onMore={reports.showMore}
        />
        <p role="status" className="sr-only">
          {heard}
        </p>
      </section>
    </Card>
  );
}
// G1's frame (G1 §4): the toolbar, the body and the one polite line, around one set of filters; the toolbar stays while rows reload.
