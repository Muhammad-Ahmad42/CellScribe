import { createStore, type StoreApi } from "zustand";

import { appError, asAppError, type AppError } from "@/lib/errors";
import type { ReadSource } from "@/lib/reads";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  CellMatch,
  ChangeCreate,
  ChangeRegistered,
  ChangesKpiPage,
} from "../schemas/changes-schema";
import { changesService } from "../services";

export type RegisterStore = ResourceStore<ChangeRegistered>;

export const registerStoreKey = (workspaceId: string) =>
  `changes.register:${workspaceId}`;

export function createRegisterStore(): RegisterStore {
  return createResourceStore<ChangeRegistered>(
    async () => {
      throw appError("defect", { title: "A register has nothing to read." });
    },
    { isEmpty: () => false },
  );
}

export function registerChange(
  store: RegisterStore,
  workspaceId: string,
  body: ChangeCreate,
) {
  return store.getState().write(
    "register",
    async (options) => ({
      data: await changesService.registerChange(workspaceId, body, options),
    }),
    { version: null, body },
  );
}

export function changesKpisSource(
  workspaceId: string,
): ReadSource<ChangesKpiPage> {
  return {
    key: `changes.kpis:${workspaceId}`,
    events: ["reset"],
    create: () =>
      createResourceStore<ChangesKpiPage>(
        async ({ signal }) => ({
          data: await changesService.listKpis(workspaceId, { signal }),
        }),
        { isEmpty: () => false, invalidatedBy: changesService.subscribe },
      ),
  };
}

export interface CellSearchState {
  query: string;
  status: "idle" | "searching" | "ready" | "error";
  matches: CellMatch[];
  error: AppError | null;
  search(workspaceId: string, query: string): Promise<void>;
  clear(): void;
}

export type CellSearchStore = StoreApi<CellSearchState>;

export function createCellSearchStore(): CellSearchStore {
  let latest = 0;
  return createStore<CellSearchState>()((set) => ({
    query: "",
    status: "idle",
    matches: [],
    error: null,
    async search(workspaceId, query) {
      latest += 1;
      const mine = latest;
      if (!query.trim()) return set({ query, status: "idle", matches: [] });
      set({ query, status: "searching", error: null });
      try {
        const matches = await changesService.searchCells(workspaceId, query);
        if (mine === latest) set({ status: "ready", matches });
      } catch (failure) {
        if (mine === latest)
          set({ status: "error", error: asAppError(failure) });
      }
    },
    clear: () => {
      latest += 1;
      set({ query: "", status: "idle", matches: [], error: null });
    },
  }));
}
// D9's register stores (D9 §6, §7): the keyed write, the KPI catalogue read once a visit, and the cell search with its latest answer.
