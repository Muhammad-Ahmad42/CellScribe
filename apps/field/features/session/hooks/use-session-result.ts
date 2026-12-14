import { useSessionResultStore } from "../store/session-result-store";

export const useResultStatus = () =>
  useSessionResultStore((state) => state.status);
export const useSessionResult = () =>
  useSessionResultStore((state) => state.result);
export const useLoadResult = () => useSessionResultStore((state) => state.load);
export const useSaveResult = () => useSessionResultStore((state) => state.save);
export const useSaving = () => useSessionResultStore((state) => state.saving);
export const useSaveFailed = () =>
  useSessionResultStore((state) => state.saveFailed);
export const useClearSaveFailure = () =>
  useSessionResultStore((state) => state.clearFailure);
export const useSavedNotice = () =>
  useSessionResultStore((state) => state.savedNotice);
// Selector hooks on K6's store: the session's results, loading, saving and its failure.
