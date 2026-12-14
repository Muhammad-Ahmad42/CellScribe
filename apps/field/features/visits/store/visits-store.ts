import { create } from "zustand";

import { toAppError, type AppError } from "@/lib/http/problem";

import {
  DOWNLOAD_STEPS,
  type DownloadStep,
  type StepState,
  type TodayVisits,
} from "../schemas/visit";
import * as visitsService from "../services/visits-service.mock";
import type { VisitsFixture } from "../mocks/visits.fixtures";

export const VISIT_VARIANTS = [
  "today",
  "notYetDownloaded",
  "inProgress",
  "finished",
  "routeVisit",
  "baselineVisit",
  "noBaseline",
] as const satisfies readonly VisitsFixture[];

export type VisitVariant = (typeof VISIT_VARIANTS)[number];

export type TodayStatus =
  "idle" | "loading" | "downloading" | "ready" | "empty" | "error";

export type TodayNotice =
  | { kind: "visitsReady"; count: number }
  | { kind: "finished"; site: string }
  | { kind: "offline" }
  | { kind: "refreshFailed"; cause: string }
  | { kind: "rateLimited"; seconds: number };

type Steps = Record<DownloadStep, StepState>;

const WAITING: Steps = {
  visits: "waiting",
  plans: "waiting",
  cells: "waiting",
};

type VisitsState = {
  status: TodayStatus;
  data: TodayVisits | null;
  steps: Steps;
  error: AppError | null;
  notice: TodayNotice | null;
  load: () => Promise<void>;
  firstDownload: () => Promise<void>;
  reload: () => Promise<void>;
  setNotice: (notice: TodayNotice | null) => void;
  pickVariant: (variant: VisitVariant) => Promise<void>;
  reset: () => void;
};

const INITIAL = {
  status: "idle" as TodayStatus,
  data: null,
  steps: WAITING,
  error: null,
  notice: null,
};

const settled = (data: TodayVisits): TodayStatus =>
  data.visits.length > 0 ? "ready" : "empty";

export const useVisitsStore = create<VisitsState>((set, get) => ({
  ...INITIAL,
  load: async () => {
    if (get().status === "loading" || get().status === "downloading") return;
    set({ status: "loading", error: null });
    try {
      const data = await visitsService.readToday();
      if (data.download.cursor === null) return get().firstDownload();
      set({ data, status: settled(data) });
    } catch (error) {
      set({ status: "error", error: toAppError(error) });
    }
  },
  firstDownload: async () => {
    set({ status: "downloading", steps: WAITING, error: null });
    for (const step of DOWNLOAD_STEPS) {
      try {
        const data = await visitsService.downloadStep(step);
        set({ steps: { ...get().steps, [step]: "done" }, data });
      } catch (error) {
        set({
          steps: { ...get().steps, [step]: "failed" },
          status: "error",
          error: toAppError(error),
        });
        return;
      }
    }
    const data = get().data;
    if (!data) return;
    set({
      status: settled(data),
      notice: { kind: "visitsReady", count: data.visits.length },
    });
  },
  reload: async () => {
    const data = await visitsService.readToday();
    set({ data, status: settled(data) });
  },
  setNotice: (notice) => set({ notice }),
  pickVariant: async (variant) => {
    visitsService.seedVisitsMock(variant);
    set(INITIAL);
    await get().load();
  },
  reset: () => set(INITIAL),
}));
// K2's store: today's visits from the local store, the first download step by step, its failure, and the notice shown as a toast.
