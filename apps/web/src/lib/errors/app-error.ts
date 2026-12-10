export const APP_ERROR_KINDS = [
  "session",
  "permission",
  "not_found",
  "conflict",
  "validation",
  "rate_limited",
  "unavailable",
  "defect",
] as const;

export type AppErrorKind = (typeof APP_ERROR_KINDS)[number];

export type ErrorCause = "timeout" | "network" | "server";

export interface AppError {
  kind: AppErrorKind;
  status: number | null;
  type: string | null;
  title: string;
  detail: string | null;
  traceId: string | null;
  fields: Record<string, string[]>;
  codes: Record<string, string[]>;
  retryAfter: number | null;
  safeToRetry: boolean;
  requiredRoles: string[];
  cause: ErrorCause | null;
}

export function isAppError(value: unknown): value is AppError {
  return (
    typeof value === "object" &&
    value !== null &&
    "kind" in value &&
    APP_ERROR_KINDS.includes((value as { kind: AppErrorKind }).kind)
  );
}
// The one error shape every service fails with (06 §6.2): kind, status, problem type and text, fields and codes, retry hints.
