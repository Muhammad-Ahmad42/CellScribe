import { createStore, type StoreApi } from "zustand";

import { asAppError, type AppError } from "@/lib/errors";
import type { ReadSource } from "@/lib/reads";
import type { LiveEventType } from "@/lib/realtime";
import { createResourceStore } from "@/lib/store";

import type {
  ReportFormat,
  ReportPage,
  ReportRead,
} from "../schemas/report-schema";
import {
  type FileOptions,
  type ReportFile,
  type ReportsService,
  reportsService,
} from "../services";

const REPORT_EVENTS: readonly LiveEventType[] = [
  "report.ready",
  "report.sent",
  "reset",
];

export function latestReportSource(
  workspaceId: string,
  service: ReportsService = reportsService,
): ReadSource<ReportPage> {
  return {
    key: `reports.latest:${workspaceId}`,
    events: REPORT_EVENTS,
    create: () =>
      createResourceStore<ReportPage>(
        async ({ signal }) => ({
          data: await service.getLatestReport(workspaceId, { signal }),
        }),
        {
          isEmpty: (page) => page.data.length === 0,
          invalidatedBy: service.subscribe,
        },
      ),
  };
}

export function reportSource(
  workspaceId: string,
  reportId: string,
  service: ReportsService = reportsService,
): ReadSource<ReportRead> {
  return {
    key: `reports.report:${workspaceId}:${reportId}`,
    events: REPORT_EVENTS,
    create: () =>
      createResourceStore<ReportRead>(
        async ({ signal }) => ({
          data: await service.getReport(workspaceId, reportId, { signal }),
        }),
        { isEmpty: () => false, invalidatedBy: service.subscribe },
      ),
  };
}

export type DownloadOutcome =
  { ok: true; file: ReportFile } | { ok: false; error: AppError };

export interface DownloadState {
  pending: ReportFormat | null;
  start(format: ReportFormat, options?: FileOptions): Promise<DownloadOutcome>;
}

export function createDownloadStore(
  workspaceId: string,
  reportId: string,
  service: ReportsService = reportsService,
): StoreApi<DownloadState> {
  return createStore<DownloadState>()((set) => ({
    pending: null,
    async start(format, options) {
      set({ pending: format });
      try {
        const file = await service.downloadFile(
          workspaceId,
          reportId,
          format,
          options,
        );
        return { ok: true, file };
      } catch (error) {
        return { ok: false, error: asAppError(error) };
      } finally {
        set({ pending: null });
      }
    },
  }));
}
// The reports stores of one workspace: the newest report, one report by ID, and a report's download with its pending format.
