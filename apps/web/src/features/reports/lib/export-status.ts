import type { AppError } from "@/lib/errors";

export type ExportStatus =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "failed"; error: AppError }
  | { kind: "rate_limited"; seconds: number }
  | { kind: "not_found" }
  | { kind: "forbidden" }
  | { kind: "too_large" };

export type ExportFailure = Exclude<ExportStatus, { kind: "idle" | "sending" }>;

const TOO_LARGE = "export-too-large";

export function exportFailureOf(error: AppError): ExportFailure {
  if (error.kind === "rate_limited") {
    return { kind: "rate_limited", seconds: error.retryAfter ?? 0 };
  }
  if (error.kind === "not_found") return { kind: "not_found" };
  if (error.kind === "permission") return { kind: "forbidden" };
  if (error.type?.endsWith(TOO_LARGE)) return { kind: "too_large" };
  return { kind: "failed", error };
}
// Sorts a failed export into the banner O9 shows (O9 §8): too large, rate limited, gone, not allowed, or a failure with its cause.
