import { useShallow } from "zustand/react/shallow";

import * as routeActions from "../store/route-actions";
import * as runActions from "../store/test-run-actions";
import { useTestRunStore } from "../store/test-run-store";

export const useRunStatus = () => useTestRunStore((state) => state.status);
export const useRunResults = () => useTestRunStore((state) => state.results);
export const useRunningTest = () => useTestRunStore((state) => state.running);
export const useRoute = () => useTestRunStore((state) => state.route);
export const useSelectPoint = () =>
  useTestRunStore((state) => state.selectPoint);

export const useRunPhase = () =>
  useTestRunStore(
    useShallow((state) => ({
      phase: state.phase,
      lostAt: state.lostAt,
      stoppedKind: state.stoppedKind,
      justDone: state.justDone,
      selectedPointId: state.selectedPointId,
    })),
  );

export const runControls = {
  load: runActions.loadRun,
  start: runActions.startTests,
  stop: runActions.stopTests,
  startRoute: routeActions.startRoute,
  stopRoute: routeActions.stopRoute,
};
// Selector hooks on K5's test-run store and its actions: start, stop, run the rest, and the route.
