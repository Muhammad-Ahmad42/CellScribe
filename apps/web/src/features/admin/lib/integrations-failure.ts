import { type AppError, errorCause } from "@/lib/errors";
import { displayName, fillTemplate } from "@/lib/format";

import type { IntegrationsWords } from "./integrations-words";

export type WriteKind = "connect" | "test" | "create" | "revoke";

export type FieldMessage = { name: string; message: string };

export type WriteFailure =
  | { to: "fields"; fields: FieldMessage[] }
  | { to: "gone"; message: string }
  | { to: "toast"; message: string; seconds?: number; retry: boolean };

const FAILED = {
  connect: "connectFailed",
  test: "testFailed",
  create: "createFailed",
  revoke: "revokeFailed",
} as const;

function fieldsOf(error: AppError): FieldMessage[] {
  return Object.entries(error.fields).flatMap(([key, lines]) => {
    const line = lines[0];
    const name = key.replace(/^\//, "");
    return line ? [{ name, message: displayName(line) }] : [];
  });
}

function causeWords(error: AppError, { toasts }: IntegrationsWords): string {
  const cause = errorCause(error);
  if (cause === "timeout") return toasts.timeout;
  if (cause === "network") return toasts.network;
  return toasts.server;
}

export function writeFailureOf(
  error: AppError,
  kind: WriteKind,
  words: IntegrationsWords,
  subject: string,
): WriteFailure {
  const { toasts } = words;
  const fields = fieldsOf(error);
  if (fields.length > 0) return { to: "fields", fields };
  if (error.kind === "not_found") return { to: "gone", message: toasts.gone };
  if (error.kind === "permission") {
    return { to: "toast", message: toasts.forbidden, retry: false };
  }
  if (error.kind === "rate_limited") {
    const seconds = error.retryAfter ?? 0;
    const message = fillTemplate(toasts.rateLimited, { seconds });
    return { to: "toast", message, seconds, retry: false };
  }
  const message = fillTemplate(toasts[FAILED[kind]], {
    name: displayName(subject),
    kind: displayName(subject),
    cause: causeWords(error, words),
  });
  return { to: "toast", message, retry: true };
}
// Where a refused J15 write shows (J15 §7, §8): messages under the fields, the gone toast, or an alert toast with Retry.
