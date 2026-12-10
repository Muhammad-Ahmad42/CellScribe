"use client";

import { type ReadView, useRead } from "@/lib/reads";

import type { ReportPage, ReportRead } from "../schemas/report-schema";
import { latestReportSource, reportSource } from "../store/reports-stores";

export function useLatestReport(
  workspaceId: string,
  enabled = true,
): ReadView<ReportPage> {
  return useRead(latestReportSource(workspaceId), enabled);
}

export function useReport(
  workspaceId: string,
  reportId: string,
  enabled = true,
): ReadView<ReportRead> {
  return useRead(reportSource(workspaceId, reportId), enabled);
}
// The reports selector hooks: the newest report for D1 and one report for E6, opened once per page visit, refreshed on report events.
