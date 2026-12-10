import type { AppError, AppErrorKind } from "@/lib/errors/app-error";

export interface WriteOptions {
  idempotencyKey: string;
  ifMatch: string | null;
}

export interface WriteRequest {
  version?: string | null;
  body?: unknown;
}

export type WriteOutcome<T> =
  { ok: true; data: T | null } | { ok: false; error: AppError };

const RETRIED_KINDS: readonly AppErrorKind[] = ["unavailable", "rate_limited"];

export interface IntentKeys {
  keyFor(intent: string): string;
  settle(intent: string, error: AppError | null): void;
}

export function requestKey(intent: string, request: WriteRequest): string {
  const { version, body } = request;
  if (version === undefined && body === undefined) return intent;
  return `${intent} ${JSON.stringify([version ?? null, body ?? null])}`;
}

export function createIntentKeys(newKey: () => string): IntentKeys {
  const keys = new Map<string, string>();
  return {
    keyFor(intent) {
      const held = keys.get(intent);
      if (held) return held;
      const made = newKey();
      keys.set(intent, made);
      return made;
    },
    settle(intent, error) {
      if (error && RETRIED_KINDS.includes(error.kind)) return;
      keys.delete(intent);
    },
  };
}

export function asConflict(error: AppError): AppError {
  return error.status === 412 ? { ...error, kind: "conflict" } : error;
}
// Write options and outcomes; one Idempotency-Key per intent and request, kept for a retry of the same body after a time-out or 429.
