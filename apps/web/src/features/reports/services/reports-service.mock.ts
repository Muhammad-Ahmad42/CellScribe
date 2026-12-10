import { type AppError, appError, signalFailure } from "@/lib/errors";
import {
  type MockShapes,
  onMockControlsChanged,
  problemFixtures,
  runMock,
} from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { createMock } from "../mocks/new-report-mock";
import { type ListMark, listReportsFor } from "../mocks/report-list-read";
import {
  REPORT_ID,
  reportFiles,
  reportPageOf,
  reportReadOf,
  reportsFixtures,
} from "../mocks/reports.fixtures";
import {
  emptyPreviewOf,
  partialPreviewOf,
  previewReadOf,
} from "../mocks/report-preview.fixtures";
import {
  emptySheetOf,
  sheetKnown,
  sheetPageOf,
} from "../mocks/report-preview-mock";
import type { ReportsVariant } from "../mocks/variants";
import type { Report } from "../schemas/report-schema";
import type { ReportsService } from "./reports-service";

const SOURCE = "reports";

const NOT_FOUND = appError("not_found", {
  status: 404,
  title: "Not found",
  traceId: "7d2f9b1c4e6a80357b9d1f3a5c7e9024",
});

const TOO_LARGE = appError("validation", {
  status: 422,
  type: "/problems/export-too-large",
  title: "Too large to export",
  traceId: "3a5c7e9b1d2f4a6c8e0b2d4f6a8c0e1b",
});

const EXPORT_FAILURES: Partial<Record<ReportsVariant, AppError>> = {
  downloadFails: problemFixtures.timeout,
  exportRateLimited: problemFixtures.rateLimited,
  exportNotFound: NOT_FOUND,
  exportTooLarge: TOO_LARGE,
};

const REPORTS: Partial<Record<ReportsVariant, Report>> = {
  built: reportsFixtures.built,
  heldForApproval: reportsFixtures.heldForApproval,
  generating: reportsFixtures.generating,
  sendFailed: reportsFixtures.sendFailed,
  dataChanged: reportsFixtures.dataChanged,
};

const variant = () => variantFor(SOURCE) as ReportsVariant | null;

function report(): Report {
  const chosen = variant();
  return structuredClone(
    (chosen && REPORTS[chosen]) ?? reportsFixtures.latestDaily,
  );
}

function failNotFound(): never {
  const problem = structuredClone(NOT_FOUND);
  signalFailure(problem, { url: null, method: null, source: SOURCE });
  throw problem;
}

function readWhen<T>(
  found: boolean,
  produce: () => T,
  shapes: MockShapes<T> = {},
) {
  return runMock(
    SOURCE,
    () => (found ? produce() : failNotFound()),
    found ? shapes : {},
  );
}

const inNorth = (workspaceId: string) => workspaceId === NORTH.id;
const known = (workspaceId: string, reportId: string) =>
  inNorth(workspaceId) && reportId === REPORT_ID;

export const reportsService: ReportsService = {
  getLatestReport: (workspaceId) =>
    readWhen(inNorth(workspaceId), () => reportPageOf(report()), {
      empty: reportPageOf(),
    }),
  listReports: (workspaceId, filters) => {
    const chosen = variant();
    const swap = (chosen && REPORTS[chosen]) || null;
    const read = (mark: ListMark = null) => listReportsFor(filters, swap, mark);
    return readWhen(inNorth(workspaceId), () => read(), {
      empty: reportPageOf(),
      stale: read("stale"),
      partial: read("partial"),
    });
  },
  getReport: (workspaceId, reportId) => {
    const read = () => reportReadOf(report());
    return readWhen(
      known(workspaceId, reportId),
      () => previewReadOf(read(), variant()),
      { empty: emptyPreviewOf(read()), partial: partialPreviewOf(read()) },
    );
  },
  getSheet: (workspaceId, reportId, sheetId, options = {}) =>
    readWhen(
      known(workspaceId, reportId) && sheetKnown(sheetId),
      () => sheetPageOf(sheetId, options, variant()),
      { empty: emptySheetOf(sheetId) },
    ),
  downloadFile: (workspaceId, reportId, format, options) =>
    readWhen(known(workspaceId, reportId), () => {
      const chosen = variant();
      const failure = chosen && EXPORT_FAILURES[chosen];
      if (failure) throw structuredClone(failure);
      const dark = format === "pdf" && options?.theme === "dark";
      const file = dark ? reportFiles.pdfDark : reportFiles[format];
      return {
        name: file.name,
        blob: new Blob([file.body], { type: file.type }),
      };
    }),
  createReport: (workspaceId, body, { idempotencyKey }) =>
    readWhen(inNorth(workspaceId), () =>
      createMock(idempotencyKey, body, variant()),
    ),
  subscribe: (listener) => onMockControlsChanged(listener, SOURCE),
};
// The mock reports service: North's report in the variant's sending state and its small demo files; 404 for any other report or workspace.
