import { useVisitDetailStore } from "../store/visit-detail-store";

export const useVisitStatus = () =>
  useVisitDetailStore((state) => state.status);
export const useVisitDetail = () => useVisitDetailStore((state) => state.visit);
export const useLoadVisit = () => useVisitDetailStore((state) => state.load);
export const useFinishVisit = () =>
  useVisitDetailStore((state) => state.finish);
export const useFinishing = () =>
  useVisitDetailStore((state) => state.finishing);
export const useFinishFailed = () =>
  useVisitDetailStore((state) => state.finishFailed);
// Selector hooks on K3's store: the visit, its status, and finishing it.
