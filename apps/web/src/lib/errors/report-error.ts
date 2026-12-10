import {
  type AppError,
  type AppErrorKind,
  isAppError,
} from "@/lib/errors/app-error";
import { asAppError } from "@/lib/errors/as-app-error";
import { now as clockNow } from "@/lib/clock";

export const REPORT_LIMIT = 50;
const SEEN_LIMIT = REPORT_LIMIT * 4;

export interface ReportedError {
  key: string;
  kind: AppErrorKind;
  status: number | null;
  title: string;
  traceId: string | null;
  at: number;
}

type Listener = (reports: readonly ReportedError[]) => void;

let reports: readonly ReportedError[] = [];
const seen = new Set<string>();
const listeners = new Set<Listener>();

function keyOf(error: unknown): string {
  const known = asAppError(error);
  if (known.traceId) return known.traceId;
  if (error instanceof Error) return error.message || error.name;
  return `${known.kind}:${known.status ?? "none"}:${known.title}`;
}

function remember(key: string) {
  seen.add(key);
  if (seen.size <= SEEN_LIMIT) return;
  const oldest = seen.values().next().value;
  if (oldest !== undefined) seen.delete(oldest);
}

export function reportError(error: unknown, now: number = clockNow()) {
  const key = keyOf(error);
  if (seen.has(key)) return false;
  remember(key);
  const { kind, status, title, traceId } = asAppError(error);
  const entry = { key, kind, status, title, traceId, at: now };
  reports = [entry, ...reports].slice(0, REPORT_LIMIT);
  for (const listener of listeners) listener(reports);
  return true;
}

export function failureOf(error: unknown): AppError {
  const failure = asAppError(error);
  if (!isAppError(error) || failure.kind === "defect") reportError(error);
  return failure;
}

export function reportedErrors(): readonly ReportedError[] {
  return reports;
}

export function subscribeReportedErrors(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function clearReportedErrors() {
  reports = [];
  seen.clear();
  for (const listener of listeners) listener(reports);
}
// Reports each error once, by trace ID or message, into a bounded in-memory list for the toolbar; nothing leaves the browser yet.
