import type { AppError, ErrorCause } from "@/lib/errors";

import type { RejectValues } from "./reject-form";

export type RejectStatus =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "failed"; cause: ErrorCause }
  | { kind: "rate_limited"; seconds: number }
  | { kind: "changed" }
  | { kind: "invalid"; field: keyof RejectValues; message: string };

export type RejectClose = "decided" | "gone" | "forbidden";

export type RejectOutcome =
  | { close: RejectClose; status?: undefined }
  | { status: RejectStatus; close?: undefined };

export const IDLE_REJECT: RejectStatus = { kind: "idle" };

const FIELDS: Readonly<Record<string, keyof RejectValues>> = {
  reason_code: "reasonCode",
  note: "note",
};

function invalidOf(error: AppError): RejectStatus {
  for (const [path, messages] of Object.entries(error.fields)) {
    const field = FIELDS[path];
    const message = messages[0];
    if (field && message) return { kind: "invalid", field, message };
  }
  return { kind: "invalid", field: "reasonCode", message: error.title };
}

export function rejectOutcome(error: AppError): RejectOutcome {
  if (error.status === 409) return { close: "decided" };
  if (error.kind === "not_found") return { close: "gone" };
  if (error.kind === "permission") return { close: "forbidden" };
  if (error.kind === "conflict") return { status: { kind: "changed" } };
  if (error.kind === "validation") return { status: invalidOf(error) };
  if (error.kind === "rate_limited") {
    return { status: { kind: "rate_limited", seconds: error.retryAfter ?? 0 } };
  }
  return { status: { kind: "failed", cause: error.cause ?? "server" } };
}
// What a failed rejection does to O7 (O7 §8): 409, 404 and 403 close it; 412, 422, 429 and a time-out or server fault keep it open.
