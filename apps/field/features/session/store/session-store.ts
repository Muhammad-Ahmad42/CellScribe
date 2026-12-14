import { create } from "zustand";

import { toAppError, type AppError } from "@/lib/http/problem";
import { useSessionStore as useDeviceSessionStore } from "@/lib/session/session-store";

import type { FieldSession, VisitContext } from "../schemas/session";
import { contextService, sessionRecords } from "../services";
import { useLiveRadioStore } from "./live-radio-store";

export type LoadStatus = "idle" | "loading" | "ready" | "missing" | "error";
export type Ask = "location" | "phoneState" | null;
export type Gate = "refused" | "approximate" | "off" | null;
export type Notice = {
  key: string;
  values?: Record<string, string | number>;
  tone: "status" | "alert";
};
export type Said = {
  key: string;
  values?: Record<string, string | number>;
  at: number;
};

export type SessionStoreState = {
  status: LoadStatus;
  visitId: string | null;
  context: VisitContext | null;
  error: AppError | null;
  ask: Ask;
  gate: Gate;
  starting: boolean;
  busy: boolean;
  phoneStateSkipped: boolean;
  notice: Notice | null;
  said: Said | null;
};

type SessionActions = {
  load: (visitId: string) => Promise<void>;
  setSession: (session: FieldSession | null) => void;
  tell: (notice: Notice | null) => void;
  say: (key: string, values?: Record<string, string | number>) => void;
  fail: (error: unknown) => void;
  reset: () => void;
};

export const INITIAL_SESSION: SessionStoreState = {
  status: "idle",
  visitId: null,
  context: null,
  error: null,
  ask: null,
  gate: null,
  starting: false,
  busy: false,
  phoneStateSkipped: false,
  notice: null,
  said: null,
};

export const useFieldSessionStore = create<SessionStoreState & SessionActions>(
  (set, get) => ({
    ...INITIAL_SESSION,
    load: async (visitId) => {
      const keep = get().visitId === visitId && get().context;
      set({ status: keep ? "ready" : "loading", visitId, error: null });
      try {
        const context = await contextService.readContext(visitId);
        set({ context, status: context ? "ready" : "missing" });
      } catch (error) {
        get().fail(error);
        set({ status: "error" });
      }
    },
    setSession: (session) => {
      const context = get().context;
      if (context) set({ context: { ...context, session } });
    },
    tell: (notice) => set({ notice }),
    say: (key, values) => set({ said: { key, values, at: Date.now() } }),
    fail: (error) => {
      const problem = toAppError(error);
      set({ error: problem });
      useDeviceSessionStore.getState().handleProblem(problem);
    },
    reset: () => set(INITIAL_SESSION),
  }),
);

useLiveRadioStore.subscribe((radio, previous) => {
  if (!radio.reading || radio.reading === previous.reading) return;
  const store = useFieldSessionStore.getState();
  const session = store.context?.session;
  if (session?.state !== "recording") return;
  sessionRecords.addSample(session.id, radio.reading);
  store.setSession({ ...session, samples: session.samples + 1 });
});
// The session store K4 and K5 share: the visit's context with its session, the permission steps, notices and announcements.
