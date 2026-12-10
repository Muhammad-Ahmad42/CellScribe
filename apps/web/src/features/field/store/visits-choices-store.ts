import { createStore, type StoreApi } from "zustand";

import { asAppError, type AppError, appError } from "@/lib/errors";
import type { ReadSource } from "@/lib/reads";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  CellMatch,
  ChangeOptions,
  TestPlanList,
  TestPointList,
  Visit,
  VisitCreate,
  VisitPeople,
} from "../schemas/visits-schema";
import { visitsService } from "../services";

const EVENTS = ["reset"] as const;

export function peopleSource(workspaceId: string): ReadSource<VisitPeople> {
  return {
    key: `field.visits.people:${workspaceId}`,
    events: EVENTS,
    create: () =>
      createResourceStore<VisitPeople>(
        async ({ signal }) => ({
          data: await visitsService.people(workspaceId, { signal }),
        }),
        { isEmpty: (list) => list.data.length === 0 },
      ),
  };
}

export function plansSource(workspaceId: string): ReadSource<TestPlanList> {
  return {
    key: `field.visits.plans:${workspaceId}`,
    events: EVENTS,
    create: () =>
      createResourceStore<TestPlanList>(async ({ signal }) => ({
        data: await visitsService.plans(workspaceId, { signal }),
      })),
  };
}

export function changesSource(workspaceId: string): ReadSource<ChangeOptions> {
  return {
    key: `field.visits.changes:${workspaceId}`,
    events: EVENTS,
    create: () =>
      createResourceStore<ChangeOptions>(async ({ signal }) => ({
        data: await visitsService.changes(workspaceId, { signal }),
      })),
  };
}

export function pointsSource(
  workspaceId: string,
  changeId: string,
  cells: readonly number[],
): ReadSource<TestPointList> {
  const sorted = [...cells].sort((a, b) => a - b);
  return {
    key: `field.visits.points:${workspaceId}:${changeId}:${sorted.join(",")}`,
    events: EVENTS,
    create: () =>
      createResourceStore<TestPointList>(async ({ signal }) => ({
        data: await visitsService.points(workspaceId, changeId, sorted, {
          signal,
        }),
      })),
  };
}

export type PlanStore = ResourceStore<Visit>;

export const planStoreKey = (workspaceId: string) =>
  `field.visits.plan:${workspaceId}`;

export function createPlanStore(): PlanStore {
  return createResourceStore<Visit>(
    async () => {
      throw appError("defect", { title: "A plan has nothing to read." });
    },
    { isEmpty: () => false },
  );
}

export function planVisit(
  store: PlanStore,
  workspaceId: string,
  body: VisitCreate,
) {
  return store.getState().write(
    "plan",
    async (options) => ({
      data: await visitsService.plan(workspaceId, body, options),
    }),
    { version: null, body },
  );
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
        const found = await visitsService.searchCells(workspaceId, query);
        if (mine === latest) set({ status: "ready", matches: found.data });
      } catch (failure) {
        if (mine === latest) {
          set({ status: "error", error: asAppError(failure) });
        }
      }
    },
    clear: () => {
      latest += 1;
      set({ query: "", status: "idle", matches: [], error: null });
    },
  }));
}
// K13's choices for the plan form: the field engineers, test plans, changes and points read once, the keyed plan, and the cell search.
