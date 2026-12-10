"use client";

import { useRunReportId } from "@/features/analyses";
import { ReportHeaderActions } from "@/features/reports";

import type { RunReportProps } from "./run-report";

export function RunReportActions({
  workspaceId,
  runId,
  words,
  access,
}: RunReportProps) {
  const reportId = useRunReportId(workspaceId, runId);
  if (typeof reportId !== "string") return null;
  return (
    <ReportHeaderActions
      workspaceId={workspaceId}
      reportId={reportId}
      words={words}
      access={access}
    />
  );
}
// E6's header actions placed by the route: the reports feature's downloads, only when the run has a report.
