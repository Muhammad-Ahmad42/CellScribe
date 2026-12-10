"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { useRunReportId } from "@/features/analyses";
import { ReportSummaryCard, type ReportsWords } from "@/features/reports";

export type RunReportProps = {
  workspaceId: string;
  runId: string;
  words: ReportsWords;
  access: AccessWords;
};

export function RunReportCard({
  workspaceId,
  runId,
  words,
  access,
}: RunReportProps) {
  const reportId = useRunReportId(workspaceId, runId);
  return (
    <ReportSummaryCard
      workspaceId={workspaceId}
      reportId={reportId}
      words={words}
      access={access}
    />
  );
}
// E6's report card placed by the route: the run's report_id from analyses handed to the reports feature's card.
