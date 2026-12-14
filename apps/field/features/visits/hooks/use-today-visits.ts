import { nextVisit } from "../lib/visit-rules";
import { useVisitsStore } from "../store/visits-store";

export const useTodayStatus = () => useVisitsStore((state) => state.status);
export const useTodayData = () => useVisitsStore((state) => state.data);
export const useDownloadSteps = () => useVisitsStore((state) => state.steps);
export const useTodayError = () => useVisitsStore((state) => state.error);
export const useTodayNotice = () => useVisitsStore((state) => state.notice);
export const useSetTodayNotice = () =>
  useVisitsStore((state) => state.setNotice);
export const useLoadToday = () => useVisitsStore((state) => state.load);
export const useRetryDownload = () =>
  useVisitsStore((state) => state.firstDownload);
export const useReloadToday = () => useVisitsStore((state) => state.reload);
export const useNextVisit = () =>
  useVisitsStore((state) => nextVisit(state.data?.visits ?? []));
export const usePickVariant = () =>
  useVisitsStore((state) => state.pickVariant);
// Selector hooks on K2's store: status, visits, download steps, error, notice, and the next visit not done.
