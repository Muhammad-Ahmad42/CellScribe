import { useValidationStore } from "../store/validation-store";

export const useRefreshVerdict = () =>
  useValidationStore((state) => state.refresh);
export const useRefreshing = () =>
  useValidationStore((state) => state.refreshing);
export const useOfflineNotice = () =>
  useValidationStore((state) => state.offlineNotice);
export const useClearNotice = () =>
  useValidationStore((state) => state.clearNotice);
// Pull to refresh on K7: reads the verdict again; the phone's own run stays local; offline it raises a toast.
