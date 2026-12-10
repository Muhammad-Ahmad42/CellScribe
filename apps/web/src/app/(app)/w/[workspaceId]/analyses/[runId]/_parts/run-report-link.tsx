"use client";

import { useRunReportId } from "@/features/analyses";
import { OpenReportLink } from "@/features/reports";

import type { RunReportProps } from "./run-report";

type RunReportLinkProps = Omit<RunReportProps, "access">;

export function RunReportLink({
  workspaceId,
  runId,
  words,
}: RunReportLinkProps) {
  const reportId = useRunReportId(workspaceId, runId);
  if (typeof reportId !== "string") return null;
  return (
    <OpenReportLink
      workspaceId={workspaceId}
      reportId={reportId}
      words={words}
    />
  );
}
// "Open the report" for E6's empty issues card, placed by the route, only when the run has a report.
