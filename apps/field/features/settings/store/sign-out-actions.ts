import type { StoreApi } from "zustand";

import { useSessionStore } from "@/lib/session/session-store";

import type { SettingsData } from "./settings-store";

type Set = StoreApi<SettingsData>["setState"];

const REVOKED = "/problems/device-revoked";

export async function confirmSignOut(set: Set): Promise<void> {
  set({ signOutStep: "signingOut", signOutError: null });
  const problem = await useSessionStore.getState().signOut();
  set({
    signOutStep: "idle",
    signOutError: problem && problem.type !== REVOKED ? problem : null,
  });
}
// K9's sign-out step over lib/session's sign-out: the wipe only after its 204; any other failure deletes nothing and shows why.
