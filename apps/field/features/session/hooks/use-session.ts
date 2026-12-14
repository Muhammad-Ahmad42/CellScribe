import { useShallow } from "zustand/react/shallow";

import { useHasCapability } from "@/lib/session/hooks";

import * as actions from "../store/session-actions";
import { useFieldSessionStore } from "../store/session-store";

export const useSessionStatus = () =>
  useFieldSessionStore((state) => state.status);
export const useVisitContext = () =>
  useFieldSessionStore((state) => state.context);
export const useFieldSession = () =>
  useFieldSessionStore((state) => state.context?.session ?? null);
export const useEnvironment = () =>
  useFieldSessionStore((state) => state.context?.environment ?? null);
export const useLoadContext = () => useFieldSessionStore((state) => state.load);
export const useNotice = () => useFieldSessionStore((state) => state.notice);
export const useTell = () => useFieldSessionStore((state) => state.tell);
export const useSaid = () => useFieldSessionStore((state) => state.said);

export const usePermissionSteps = () =>
  useFieldSessionStore(
    useShallow((state) => ({
      ask: state.ask,
      gate: state.gate,
      starting: state.starting,
      busy: state.busy,
      phoneStateSkipped: state.phoneStateSkipped,
    })),
  );

export function useCanRecord(): boolean {
  const capable = useHasCapability("field_sessions.record");
  const access = useFieldSessionStore(
    (state) => state.context?.environment.access,
  );
  return capable && access !== "viewOnly";
}

export const sessionControls = {
  start: actions.startSession,
  answer: actions.answerAsk,
  pause: actions.pauseSession,
  resume: actions.resumeSession,
  mark: actions.markPoint,
  stop: actions.stopSession,
  openSettings: actions.openSettings,
};
// Selector hooks on the shared session store, whether this person may record, and the session's actions for K4 and K5.
