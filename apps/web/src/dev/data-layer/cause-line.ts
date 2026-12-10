import { type AppError, errorCause } from "@/lib/errors";

import type { StateWords } from "./data-words";

export function causeLine(error: AppError, words: StateWords): string {
  if (error.kind === "rate_limited") {
    const seconds = String(error.retryAfter ?? 0);
    return words.cause.rateLimited.replace("{seconds}", seconds);
  }
  const cause = errorCause(error);
  if (cause === "timeout") return words.cause.timeout;
  if (cause === "network") return words.cause.network;
  return words.cause.server;
}

export function referenceLine(error: AppError, words: StateWords) {
  return error.traceId
    ? words.reference.replace("{traceId}", error.traceId)
    : undefined;
}
// The shared error lines of 06 §9 for the data page: the cause from the AppError, the rate limit's wait, and the trace reference.
