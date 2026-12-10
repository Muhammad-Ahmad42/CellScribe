import type { AppError } from "@/lib/errors/app-error";
import { reportError } from "@/lib/errors/report-error";

export interface SignalContext {
  url: string | null;
  method: string | null;
  source?: string | null;
}

export type SignalListener = (error: AppError, context: SignalContext) => void;

const sessionLost = new Set<SignalListener>();
const permissionDenied = new Set<SignalListener>();

function register(listeners: Set<SignalListener>, listener: SignalListener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function onSessionLost(listener: SignalListener): () => void {
  return register(sessionLost, listener);
}

export function onPermissionDenied(listener: SignalListener): () => void {
  return register(permissionDenied, listener);
}

export function signalFailure(error: AppError, context: SignalContext) {
  if (error.kind === "session") {
    for (const listener of sessionLost) listener(error, context);
  } else if (error.kind === "permission") {
    for (const listener of permissionDenied) listener(error, context);
  } else if (error.kind === "defect") {
    reportError(error);
  }
}
// What a failed call tells the app: a 401 to the session's listeners, a 403 to its /v1/me refresh, a defect to the report.
