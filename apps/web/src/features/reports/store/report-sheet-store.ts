import { createStore, type StoreApi } from "zustand";

import { type AppError, asAppError } from "@/lib/errors";

import type {
  ReportSheetColumn,
  ReportSheetNote,
  ReportSheetPage,
  ReportSheetRow,
} from "../schemas/report-sheet-schema";
import { type ReportsService, reportsService } from "../services";

export type SheetStatus = "idle" | "loading" | "ready" | "error";

export interface SheetState {
  status: SheetStatus;
  error: AppError | null;
  columns: ReportSheetColumn[];
  rows: ReportSheetRow[];
  notes: ReportSheetNote[];
  total: number;
  nextCursor: string | null;
  loadingMore: boolean;
  moreError: AppError | null;
  load(): Promise<void>;
  more(): Promise<void>;
  reload(): Promise<void>;
}

const FIRST: Pick<
  SheetState,
  "columns" | "rows" | "notes" | "total" | "nextCursor"
> = { columns: [], rows: [], notes: [], total: 0, nextCursor: null };

function appended(state: SheetState, page: ReportSheetPage) {
  const next = { total: page.total, nextCursor: page.next_cursor };
  if (page.kind === "notes") {
    return { ...next, notes: [...state.notes, ...page.data] };
  }
  return {
    ...next,
    columns: page.columns,
    rows: [...state.rows, ...page.data],
  };
}

type Setter = StoreApi<SheetState>["setState"];
type Getter = StoreApi<SheetState>["getState"];
type Read = (cursor?: string) => Promise<ReportSheetPage>;

function actionsOf(set: Setter, get: Getter, read: Read) {
  let turn = 0;
  async function reload() {
    const mine = ++turn;
    set({ status: "loading", error: null, ...FIRST });
    try {
      const page = await read();
      if (mine !== turn) return;
      set({ ...appended(get(), page), status: "ready" });
    } catch (failure) {
      if (mine === turn) set({ status: "error", error: asAppError(failure) });
    }
  }
  async function more() {
    const { nextCursor, loadingMore } = get();
    if (!nextCursor || loadingMore) return;
    const mine = turn;
    set({ loadingMore: true, moreError: null });
    try {
      const page = await read(nextCursor);
      if (mine === turn) set({ ...appended(get(), page) });
    } catch (failure) {
      if (mine === turn) set({ moreError: asAppError(failure) });
    } finally {
      set({ loadingMore: false });
    }
  }
  const load = async () => {
    if (get().status === "idle") await reload();
  };
  return { load, more, reload };
}

export function createSheetStore(
  workspaceId: string,
  reportId: string,
  sheetId: string,
  service: ReportsService = reportsService,
): StoreApi<SheetState> {
  const read: Read = (cursor) =>
    service.getSheet(workspaceId, reportId, sheetId, { cursor });
  return createStore<SheetState>()((set, get) => ({
    status: "idle",
    error: null,
    ...FIRST,
    loadingMore: false,
    moreError: null,
    ...actionsOf(set, get, read),
  }));
}
// One sheet of one report (G2 §6, §7): its first page once, the rows that join at the foot with the cursor, and the reads that failed.
