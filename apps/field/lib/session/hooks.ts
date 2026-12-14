import { useSessionStore } from "./session-store";

export const useSessionStatus = () => useSessionStore((state) => state.status);
export const useDeviceSession = () => useSessionStore((state) => state.session);
export const useSavedServer = () => useSessionStore((state) => state.server);
export const useRemovalNotice = () => useSessionStore((state) => state.notice);
export const useMinAppVersion = () =>
  useSessionStore((state) => state.minAppVersion);
export const useWorkspaceZone = () =>
  useSessionStore((state) => state.session?.workspace.zone ?? null);
export const useHasCapability = (capability: string) =>
  useSessionStore(
    (state) => state.session?.capabilities.includes(capability) ?? false,
  );
export const useHasFlag = (flag: string) =>
  useSessionStore((state) => state.session?.flags.includes(flag) ?? false);
export const useBootSession = () => useSessionStore((state) => state.boot);
export const useOpenToday = () => useSessionStore((state) => state.openToday);
export const useSignOut = () => useSessionStore((state) => state.signOut);
export const useClearNotice = () =>
  useSessionStore((state) => state.clearNotice);
export const useRefreshSession = () =>
  useSessionStore((state) => state.refresh);
// Selector hooks on the device session store, for components and features.
