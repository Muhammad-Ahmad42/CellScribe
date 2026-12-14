import { create } from "zustand";

import { toAppError } from "@/lib/http/problem";
import { useSessionStore as useDeviceSessionStore } from "@/lib/session/session-store";
import { enqueueOutbox } from "@/lib/sync/hooks";

import type { SessionResult } from "../schemas/results";
import { resultRecords } from "../services";

type ResultStatus = "idle" | "loading" | "ready" | "missing" | "error";

type SessionResultState = {
  status: ResultStatus;
  sessionId: string | null;
  result: SessionResult | null;
  saving: boolean;
  saveFailed: boolean;
  savedNotice: number;
  load: (sessionId: string) => Promise<void>;
  save: () => Promise<boolean>;
  clearFailure: () => void;
  reset: () => void;
};

const INITIAL = {
  status: "idle" as ResultStatus,
  sessionId: null,
  result: null,
  saving: false,
  saveFailed: false,
  savedNotice: 0,
};

const now = () => new Date().toISOString();

export const useSessionResultStore = create<SessionResultState>((set, get) => ({
  ...INITIAL,
  load: async (sessionId) => {
    set({ ...INITIAL, status: "loading", sessionId });
    try {
      const result = await resultRecords.readSessionResult(sessionId);
      set({ result, status: result ? "ready" : "missing" });
    } catch (error) {
      useDeviceSessionStore.getState().handleProblem(toAppError(error));
      set({ status: "error" });
    }
  },
  save: async () => {
    const { result, saving } = get();
    if (!result || saving) return false;
    if (result.session.state === "saved" || result.session.state === "synced")
      return true;
    set({ saving: true, saveFailed: false });
    try {
      const saved = await resultRecords.saveSession(result.session.id, now());
      await enqueueOutbox({
        kind: "session",
        session_id: saved.session.id,
        visit_id: saved.session.visit_id,
        label: saved.site_code,
        plan_name: saved.plan_name,
      });
      set({ result: saved, saving: false, savedNotice: get().savedNotice + 1 });
      void resultRecords.followSync(saved.session.id, now()).then((next) => {
        if (next && get().sessionId === next.session.id) set({ result: next });
      });
      return true;
    } catch (error) {
      useDeviceSessionStore.getState().handleProblem(toAppError(error));
      set({ saving: false, saveFailed: true });
      return false;
    }
  },
  clearFailure: () => set({ saveFailed: false }),
  reset: () => set(INITIAL),
}));
// K6's store: one session's results read from the phone, saving them into the upload queue, and following the upload.
