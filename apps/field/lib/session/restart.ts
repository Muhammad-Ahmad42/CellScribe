import { resetMockVault } from "./services/vault.mock";
import { useSessionStore } from "./session-store";
import { useSyncStore } from "@/lib/sync/sync-store";

export async function restartPhone(): Promise<void> {
  resetMockVault();
  useSyncStore.getState().reset();
  useSessionStore.setState({
    status: "loading",
    session: null,
    notice: null,
    minAppVersion: null,
  });
  await useSessionStore.getState().boot();
}

export const useRestartPhone = () => restartPhone;
// Restarts the phone on mock data, as the scenario menu asks: the vault and stores start again and the guard reruns.
