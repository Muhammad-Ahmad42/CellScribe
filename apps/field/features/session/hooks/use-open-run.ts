import { useEffect, useRef } from "react";

import { useRadioListener } from "./use-live-radio";
import {
  sessionControls,
  useLoadContext,
  usePermissionSteps,
  useSessionStatus,
  useVisitContext,
} from "./use-session";
import { runControls, useSelectPoint } from "./use-test-run";
import { useSessionVariant } from "./use-variant";

export function useOpenRun(visitId: string, pointId: string | null) {
  const status = useSessionStatus();
  const context = useVisitContext();
  const load = useLoadContext();
  const variant = useSessionVariant();
  const select = useSelectPoint();
  const steps = usePermissionSteps();
  const started = useRef(false);
  useEffect(() => {
    started.current = false;
    void load(visitId)
      .then(() => runControls.load())
      .then(() => pointId && select(pointId));
  }, [load, visitId, variant, pointId, select]);
  const needsStart =
    status === "ready" &&
    Boolean(context?.plan) &&
    !context?.session &&
    !steps.gate &&
    !steps.ask;
  useEffect(() => {
    if (!needsStart || started.current) return;
    started.current = true;
    void sessionControls.start().then(() => runControls.load());
  }, [needsStart]);
  useRadioListener(status === "ready");
  return { status, context, steps };
}
// Opening K5: read the visit's context and run, select the point asked for, start the session if none runs, and listen to the radio.
