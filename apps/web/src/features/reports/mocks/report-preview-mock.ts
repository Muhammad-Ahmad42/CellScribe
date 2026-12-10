import { problemFixtures } from "@/lib/mock";

import type { ReportSheetPage } from "../schemas/report-sheet-schema";
import type { SheetOptions } from "../services/reports-service";
import { reportNotes } from "./report-notes.fixtures";
import {
  columnsOf,
  decodeCursor,
  encodeCursor,
  REPORT_SHEETS,
  reportSheetsFixtures,
  sheetRowsOf,
} from "./report-sheets.fixtures";

const PAGE = 50;
const SPARED = "episodes";

export const sheetKnown = (sheetId: string) =>
  REPORT_SHEETS.some((sheet) => sheet.id === sheetId);

export function emptySheetOf(sheetId: string): ReportSheetPage {
  return sheetId === "notes"
    ? reportSheetsFixtures.emptyNotes
    : reportSheetsFixtures.emptyTable(sheetId);
}

function windowOf<T>(all: T[], options: SheetOptions) {
  const from = decodeCursor(options.cursor);
  const to = from + (options.limit ?? PAGE);
  return {
    data: all.slice(from, to),
    total: all.length,
    next_cursor: to < all.length ? encodeCursor(to) : null,
  };
}

export function sheetPageOf(
  sheetId: string,
  options: SheetOptions,
  variant: string | null,
): ReportSheetPage {
  if (variant === "sheetFails" && sheetId !== SPARED) {
    throw structuredClone(problemFixtures.unavailable);
  }
  if (sheetId === "notes") {
    return { kind: "notes", ...windowOf(reportNotes(), options) };
  }
  const rows = sheetRowsOf(sheetId) ?? [];
  return {
    kind: "table",
    columns: columnsOf(sheetId),
    ...windowOf(rows, options),
  };
}
// The mock's sheet reads (G2 §6): a cursor page of 50 rows of one of the nine sheets, or its empty page, and the one sheet that fails.
