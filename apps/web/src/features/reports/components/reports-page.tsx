"use client";

import { useState } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { showsInPlace } from "@/components/feedback/failed-in-place";
import { PageHeader } from "@/components/layout/page-header";
import { useZoneClock } from "@/lib/reads";

import { useFocusNewReport } from "../hooks/use-focus-new-report";
import { useNewReportOpener } from "../hooks/use-new-report-opener";
import type { NewReportWords } from "../lib/new-report-words";
import type { ReportCreated } from "../schemas/report-created-schema";
import { useReportList } from "../hooks/use-report-list";
import { useReportsQuery } from "../hooks/use-reports-query";
import type { ReportListWords } from "../lib/report-list-words";
import type { ReportList } from "../store/reports-list-store";
import { NewReportSlot } from "./new-report-slot";
import { ReportsFailure } from "./reports-failure";
import { ReportsListActions } from "./reports-list-actions";
import { ReportsPanel } from "./reports-panel";
import { ReportsStale } from "./reports-stale";

export type ReportsPageProps = {
  workspaceId: string;
  words: ReportListWords;
  newWords: NewReportWords;
  access: AccessWords;
};

function useHeld(list: ReportList | null): ReportList | null {
  const [held, setHeld] = useState<ReportList | null>(null);
  if (list && list !== held) setHeld(list);
  return list ?? held;
}

export function ReportsPage(props: ReportsPageProps) {
  const { workspaceId, words, newWords, access } = props;
  const query = useReportsQuery();
  const reports = useReportList(workspaceId, query.filters);
  const clock = useZoneClock(workspaceId);
  const list = useHeld(reports.resource.data);
  const opener = useNewReportOpener();
  const focusNew = useFocusNewReport(list?.items ?? null);
  const { error } = reports.resource;
  if (showsInPlace(error)) {
    const failure = { workspaceId, page: words.title, title: words.error };
    return (
      <ReportsFailure
        {...failure}
        {...{ error, access }}
        onRetry={reports.retry}
      />
    );
  }
  const open = () => {
    const from = document.activeElement;
    opener.open(from instanceof HTMLElement ? from : null);
  };
  const created = ({ report }: ReportCreated) => {
    focusNew(report.id);
    reports.retry();
    opener.created();
  };
  return (
    <>
      <PageHeader
        title={words.title}
        description={words.line}
        actions={
          <ReportsListActions
            workspaceId={workspaceId}
            words={words}
            onCreate={open}
          />
        }
        className="max-tablet:[&>div:last-child]:w-full"
      />
      {list?.stale ? (
        <ReportsStale stale={list.stale} words={words} clock={clock} />
      ) : null}
      <ReportsPanel
        {...{ workspaceId, words, access, clock, query, reports }}
        onCreate={open}
      />
      <NewReportSlot
        workspaceId={workspaceId}
        words={newWords}
        open={opener.opened}
        onClose={opener.close}
        onCreated={created}
      />
    </>
  );
}
// G1 Reports (G1 §4): the header with "Create a report", the stale banner and the reports frame; A8 or A9 in place on a 403 or 404.
