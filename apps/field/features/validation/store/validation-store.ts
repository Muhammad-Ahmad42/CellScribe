import { create } from "zustand";

import { OFFLINE_TYPE, toAppError, type AppError } from "@/lib/http/problem";
import { useSessionStore } from "@/lib/session/session-store";

import type { VerdictRead } from "../lib/validation-view";
import type { Validation, Verdict } from "../schemas/validation";
import * as validationService from "../services/validation-service.mock";

export type ValidationStatus = "idle" | "loading" | "ready" | "error";

type ValidationState = {
  status: ValidationStatus;
  visitId: string | null;
  data: Validation | null;
  error: AppError | null;
  verdict: Verdict | null;
  read: VerdictRead;
  readAt: string | null;
  refreshing: boolean;
  changed: Verdict["state"] | null;
  offlineNotice: boolean;
  load: (visitId: string) => Promise<void>;
  refresh: () => Promise<void>;
  pick: (visitId: string, fixture: ValidationFixture) => Promise<void>;
  clearNotice: () => void;
  reset: () => void;
};

export const VALIDATION_FIXTURES = validationService.VALIDATION_FIXTURES;
export type ValidationFixture = validationService.ValidationFixture;

const INITIAL = {
  status: "idle" as ValidationStatus,
  visitId: null,
  data: null,
  error: null,
  verdict: null,
  read: "idle" as VerdictRead,
  readAt: null,
  refreshing: false,
  changed: null,
  offlineNotice: false,
};

function readFailure(problem: AppError): VerdictRead {
  if (problem.type === OFFLINE_TYPE) return "offline";
  return problem.status === 403 ? "forbidden" : "error";
}

async function readVerdictState(): Promise<Partial<ValidationState>> {
  try {
    const verdict = await validationService.readVerdict();
    return { verdict, read: "ready", readAt: null };
  } catch (error) {
    const problem = toAppError(error);
    useSessionStore.getState().handleProblem(problem);
    const read = readFailure(problem);
    if (read !== "offline") return { verdict: null, read };
    const last = await validationService.readLastVerdict();
    return {
      verdict: last?.verdict ?? null,
      read,
      readAt: last?.read_at ?? null,
    };
  }
}

export const useValidationStore = create<ValidationState>((set, get) => ({
  ...INITIAL,
  load: async (visitId) => {
    set({ ...INITIAL, status: "loading", visitId });
    try {
      const data = await validationService.readValidation(visitId);
      const verdict = data.change ? await readVerdictState() : {};
      set({ ...verdict, data, status: "ready" });
    } catch (error) {
      const problem = toAppError(error);
      useSessionStore.getState().handleProblem(problem);
      set({ status: "error", error: problem });
    }
  },
  refresh: async () => {
    const { data, refreshing, verdict } = get();
    if (!data?.change || refreshing) return;
    set({ refreshing: true, changed: null });
    const next = await readVerdictState();
    const state = next.verdict?.state ?? null;
    const changed = state && state !== verdict?.state ? state : null;
    const offlineNotice = next.read === "offline";
    set({ ...next, refreshing: false, changed, offlineNotice });
  },
  pick: async (visitId, fixture) => {
    validationService.seedValidationMock(fixture);
    await get().load(visitId);
  },
  clearNotice: () => set({ offlineNotice: false }),
  reset: () => set(INITIAL),
}));
// K7's store, keyed by visit: the phone's change, baseline and run, the verdict read with its offline copy, and pull to refresh.
