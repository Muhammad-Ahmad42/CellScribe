import type { AppError, ErrorCause } from "@/lib/errors/app-error";

export type { ErrorCause };

export const TIMEOUT_TITLE = "Request timed out";
export const NETWORK_TITLE = "Connection dropped";

export function errorCause(error: AppError): ErrorCause | null {
  return error.kind === "unavailable" ? error.cause : null;
}
// The cause an unavailable error names in its copy (06 §9): a time-out, a dropped connection or a server problem.
