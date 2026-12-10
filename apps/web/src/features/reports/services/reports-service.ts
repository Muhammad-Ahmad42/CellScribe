import type { WriteOptions } from "@/lib/store";

import type { ReportSheetPage } from "../schemas/report-sheet-schema";

import type { ReportFilters } from "../schemas/report-filters";
import type { ReportCreate } from "../schemas/new-report-schema";
import type { ReportCreated } from "../schemas/report-created-schema";
import type {
  ReportFormat,
  ReportTheme,
  ReportPage,
  ReportRead,
} from "../schemas/report-schema";

export interface ReadOptions {
  signal?: AbortSignal;
}

export interface FileOptions {
  theme?: ReportTheme;
  signal?: AbortSignal;
}

export interface SheetOptions {
  limit?: number;
  cursor?: string;
  signal?: AbortSignal;
}

export interface ReportFile {
  name: string;
  blob: Blob;
}

export interface ReportsService {
  getLatestReport(
    workspaceId: string,
    options?: ReadOptions,
  ): Promise<ReportPage>;
  listReports(
    workspaceId: string,
    filters: ReportFilters,
    options?: ReadOptions,
  ): Promise<ReportPage>;
  getReport(
    workspaceId: string,
    reportId: string,
    options?: ReadOptions,
  ): Promise<ReportRead>;
  getSheet(
    workspaceId: string,
    reportId: string,
    sheetId: string,
    options?: SheetOptions,
  ): Promise<ReportSheetPage>;
  downloadFile(
    workspaceId: string,
    reportId: string,
    format: ReportFormat,
    options?: FileOptions,
  ): Promise<ReportFile>;
  createReport(
    workspaceId: string,
    body: ReportCreate,
    options: WriteOptions,
  ): Promise<ReportCreated>;
  subscribe?(listener: () => void): () => void;
}
// The reports service: the newest report (listReports, limit 1), one report (getReport) and its Excel or PDF file in a light or dark look.
