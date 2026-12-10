import type { ReportFilters } from "../schemas/report-filters";
import type { Report, ReportPage } from "../schemas/report-schema";
import { createdReportsKept } from "./new-report-mock";
import {
  reportListFixtures,
  reportListItems,
  reportListPage,
} from "./report-list.fixtures";
import { REPORT_ID } from "./reports.fixtures";

const PAGE_SIZE = 50;
const READY = new Set(["built", "waiting_for_approval", "sent"]);
const PARTIAL_DAY = "2026-11-15";

function matches(item: Report, { kind, state, day }: ReportFilters) {
  if (kind?.length && !kind.includes(item.kind)) return false;
  if (state === "ready" && !READY.has(item.status)) return false;
  if (state && state !== "ready" && item.status !== state) return false;
  return !day || (item.period.from <= day && day <= item.period.to);
}

function shown(item: Report, swap: Report | null, partial: boolean) {
  if (swap && item.id === REPORT_ID) return { ...swap, id: item.id };
  const mark = reportListFixtures.partialRow.partial;
  const here = item.kind === "daily" && item.period.from === PARTIAL_DAY;
  return partial && here ? { ...item, partial: mark } : item;
}

export type ListMark = "partial" | "stale" | null;

export function listReportsFor(
  filters: ReportFilters,
  swap: Report | null,
  mark: ListMark = null,
): ReportPage {
  const own = [...createdReportsKept()].reverse();
  const all = [
    ...own,
    ...reportListItems.map((item) => shown(item, swap, mark === "partial")),
  ];
  const rows = all.filter((item) => matches(item, filters));
  const from = Number(filters.cursor ?? 0) || 0;
  const to = from + (filters.limit ?? PAGE_SIZE);
  const cursor = to < rows.length ? String(to) : null;
  const page = reportListPage(rows.slice(from, to), cursor);
  const stale = mark === "stale" ? reportListFixtures.stale : null;
  return structuredClone({ ...page, stale });
}
// The mock list of G1 (G1 §6): the fixtures filtered by kind, state and day, newest first, paged by a numeric cursor.
