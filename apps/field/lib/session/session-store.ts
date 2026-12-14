import { create } from "zustand";

import { appVersion, isVersionBelow } from "@/lib/config/app-config";
import { configureHttp } from "@/lib/http/client";
import { toAppError, type AppError } from "@/lib/http/problem";
import { useSyncStore } from "@/lib/sync/sync-store";

import { idempotencyKey } from "./idempotency-key";
import { deviceSessionService, vault } from "./services";
import type {
  DeviceSession,
  RemovalNotice,
  SessionStatus,
} from "./session-schema";

type Enrolment = {
  server: string;
  deviceToken: string;
  session: DeviceSession;
};

type SessionState = {
  status: SessionStatus;
  session: DeviceSession | null;
  server: string | null;
  notice: RemovalNotice | null;
  minAppVersion: string | null;
  boot: () => Promise<void>;
  refresh: () => Promise<void>;
  handleProblem: (problem: AppError) => void;
  saveEnrolment: (enrolment: Enrolment) => Promise<void>;
  openToday: () => void;
  wipe: (notice: RemovalNotice) => Promise<void>;
  signOut: () => Promise<AppError | null>;
  clearNotice: () => void;
};

let deviceToken: string | null = null;

export const useSessionStore = create<SessionState>((set, get) => ({
  status: "loading",
  session: null,
  server: null,
  notice: null,
  minAppVersion: null,
  boot: async () => {
    const contents = await vault.readVault();
    deviceToken = contents.deviceToken;
    const base = {
      server: contents.server,
      notice: contents.notice,
      session: contents.session,
    };
    if (!contents.deviceToken || !contents.session)
      return set({ ...base, status: "signedOut" });
    const floor = contents.session.min_app_version;
    if (isVersionBelow(appVersion, floor))
      return set({ ...base, status: "tooOld", minAppVersion: floor });
    set({ ...base, status: "enrolled" });
    void get().refresh();
  },
  refresh: async () => {
    try {
      const session = await deviceSessionService.readDeviceSession();
      await vault.writeVault({ session });
      set({ session });
    } catch (error) {
      get().handleProblem(toAppError(error));
    }
  },
  handleProblem: (problem) => {
    const workspaceName = get().session?.workspace.name ?? "";
    if (problem.type === "/problems/device-revoked")
      void get().wipe({
        reason: "revoked",
        workspaceName,
        deletedCount: useSyncStore.getState().summary?.waiting_count ?? 0,
      });
    if (problem.type === "/problems/device-expired") set({ status: "expired" });
    if (problem.type === "/problems/app-too-old")
      set({ status: "tooOld", minAppVersion: problem.min_app_version ?? null });
    if (problem.type === "/problems/forbidden") useSyncStore.getState().stop();
  },
  saveEnrolment: async ({ server, deviceToken: token, session }) => {
    await vault.writeVault({ server, session });
    await vault.writeVault({ deviceToken: token });
    deviceToken = token;
    set({ server, session });
  },
  openToday: () => set({ status: "enrolled", notice: null }),
  wipe: async (notice) => {
    await vault.clearVault(notice);
    deviceToken = null;
    useSyncStore.getState().reset();
    set({ status: "signedOut", session: null, notice });
  },
  signOut: async () => {
    try {
      await deviceSessionService.signOutDevice(idempotencyKey("sign-out"));
    } catch (error) {
      const problem = toAppError(error);
      get().handleProblem(problem);
      return problem;
    }
    await get().wipe({ reason: "signedOut" });
    return null;
  },
  clearNotice: () => set({ notice: null }),
}));

configureHttp({
  baseUrl: () => useSessionStore.getState().server,
  deviceToken: () => deviceToken,
  onProblem: (problem) => useSessionStore.getState().handleProblem(problem),
});

export function reportProblem(error: unknown): AppError {
  const problem = toAppError(error);
  useSessionStore.getState().handleProblem(problem);
  return problem;
}
// The device session store: the guard's status, the vault's enrolment, the wipe, and a sign-out that wipes only after 204.
