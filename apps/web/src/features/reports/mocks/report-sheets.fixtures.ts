import type { ReportRead } from "../schemas/report-schema";
import type {
  ReportSheetColumn,
  ReportSheetPage,
  ReportSheetRow,
} from "../schemas/report-sheet-schema";
import {
  cellNameOf,
  issueIdOf,
  KPI_COLUMNS,
  KPI_SHEETS,
  kpiRows,
} from "./report-kpi-rows.fixtures";
import { reportNotes } from "./report-notes.fixtures";

type Sheet = ReportRead["sheets"][number];

const text = (value: string) => ({ type: "text", value }) as const;

const EPISODE_COLUMNS: ReportSheetColumn[] = [
  { key: "episode", label: "Episode", type: "text", align: "start" },
  { key: "severity", label: "Severity", type: "severity", align: "start" },
  { key: "when", label: "When", type: "days", align: "start" },
  { key: "where", label: "Where", type: "text", align: "start" },
  { key: "kpis", label: "KPIs", type: "text", align: "start" },
  { key: "cause", label: "Likely shared cause", type: "text", align: "start" },
];

const HEALTH_COLUMNS: ReportSheetColumn[] = [
  { key: "cell", label: "Cell", type: "cell", align: "start" },
  { key: "kpi", label: "KPI", type: "text", align: "start" },
  { key: "day", label: "Day", type: "text", align: "start" },
  { key: "flag", label: "What was flagged", type: "text", align: "start" },
];

const FLAGS = [
  "No rows in the file",
  "/0 in the source",
  "NIL in the source",
  "Outage day set aside",
] as const;

const HEALTH_ROWS = 117;

function episodeRows(): ReportSheetRow[] {
  return [
    {
      id: "r1",
      issue_id: null,
      cells: {
        episode: text("Transport drop · R-12"),
        severity: { type: "severity", value: "critical" },
        when: { type: "days", from: "2026-11-16", to: null },
        where: text("23 cells on 8 sites"),
        kpis: text("PSCell change success · SgNB addition success"),
        cause: text("Transport · High · 82%"),
      },
    },
    {
      id: "r2",
      issue_id: null,
      cells: {
        episode: text("Backhaul loss · R-13"),
        severity: { type: "severity", value: "major" },
        when: { type: "days", from: "2026-11-17", to: "2026-11-17" },
        where: text("9 cells on 3 sites"),
        kpis: text("RRC setup success"),
        cause: text("Power · Medium · 61%"),
      },
    },
  ];
}

function healthRows(): ReportSheetRow[] {
  return Array.from({ length: HEALTH_ROWS }, (_, at) => ({
    id: `r${at + 1}`,
    issue_id: at % 5 === 0 ? issueIdOf(at % 31) : null,
    cells: {
      cell: {
        type: "cell",
        name: cellNameOf(at % 31),
        sub: at % 2 === 0 ? "Site 0412 · n78" : null,
      },
      kpi: text(KPI_SHEETS[at % KPI_SHEETS.length]!.title),
      day: text("17 Nov"),
      flag: text(FLAGS[at % FLAGS.length]!),
    },
  }));
}

export const REPORT_SHEETS: readonly Sheet[] = [
  ...KPI_SHEETS.map((sheet) => ({
    id: sheet.id,
    kind: "kpi" as const,
    title: sheet.title,
    row_count: kpiRows(sheet.id).length,
  })),
  { id: "episodes", kind: "episodes", title: "Episodes", row_count: 2 },
  { id: "notes", kind: "notes", title: "Notes", row_count: 15 },
  {
    id: "data-health",
    kind: "data_health",
    title: "Data health",
    row_count: HEALTH_ROWS,
  },
];

export function sheetRowsOf(sheetId: string): ReportSheetRow[] | null {
  if (sheetId === "episodes") return episodeRows();
  if (sheetId === "data-health") return healthRows();
  return KPI_SHEETS.some((sheet) => sheet.id === sheetId)
    ? kpiRows(sheetId)
    : null;
}

export function columnsOf(sheetId: string): ReportSheetColumn[] {
  if (sheetId === "episodes") return EPISODE_COLUMNS;
  if (sheetId === "data-health") return HEALTH_COLUMNS;
  return KPI_COLUMNS.map((column) => ({ ...column }));
}

export const encodeCursor = (row: number) =>
  btoa(JSON.stringify({ row })).replace(/=+$/, "");

export function decodeCursor(cursor: string | undefined): number {
  if (!cursor) return 0;
  try {
    const parsed: unknown = JSON.parse(atob(cursor));
    const row = (parsed as { row?: unknown }).row;
    return typeof row === "number" && row >= 0 ? row : 0;
  } catch {
    return 0;
  }
}

export const reportSheetsFixtures = {
  emptyTable: (sheetId: string): ReportSheetPage => ({
    kind: "table",
    columns: columnsOf(sheetId),
    data: [],
    total: 0,
    next_cursor: null,
  }),
  emptyNotes: {
    kind: "notes",
    data: [],
    total: 0,
    next_cursor: null,
  } as ReportSheetPage,
  notes: reportNotes,
} satisfies Record<string, unknown>;
// G2's sheets (G2 §6): the nine sheets of the 17 Nov report with their columns and rows, the cursor the mock pages by, and the empty pages.
