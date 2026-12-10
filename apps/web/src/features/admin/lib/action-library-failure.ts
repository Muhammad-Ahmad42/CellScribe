import { type AppError, errorCause } from "@/lib/errors";
import { displayName, fillTemplate } from "@/lib/format";

import type { ActionLibraryWords } from "./action-library-words";

export type WriteKind = "add" | "save" | "retire";

export type FieldName = "cause" | "title" | "owner" | "reference";

export type WriteFailure =
  | { to: "fields"; fields: { name: FieldName; message: string }[] }
  | { to: "conflict" }
  | { to: "gone"; message: string }
  | { to: "toast"; message: string; seconds?: number; retry: boolean };

const FIELD_KEYS: Record<string, FieldName> = {
  cause_code: "cause",
  title: "title",
  owner: "owner",
  reference: "reference",
};

function fieldsOf(error: AppError) {
  return Object.entries(error.fields).flatMap(([key, lines]) => {
    const name = FIELD_KEYS[key.replace(/^\//, "")];
    const line = lines[0];
    return name && line ? [{ name, message: displayName(line) }] : [];
  });
}

function causeWords(error: AppError, words: ActionLibraryWords): string {
  const cause = errorCause(error);
  if (cause === "timeout") return words.toasts.timeout;
  if (cause === "network") return words.toasts.network;
  return words.toasts.server;
}

const FAILED: Record<WriteKind, "addFailed" | "saveFailed" | "retireFailed"> = {
  add: "addFailed",
  save: "saveFailed",
  retire: "retireFailed",
};

export function writeFailureOf(
  error: AppError,
  kind: WriteKind,
  words: ActionLibraryWords,
): WriteFailure {
  const { toasts } = words;
  if (error.status === 409 && kind !== "retire") {
    const message = words.rules.titleTaken;
    return { to: "fields", fields: [{ name: "title", message }] };
  }
  const fields = fieldsOf(error);
  if (fields.length > 0) return { to: "fields", fields };
  if (error.status === 412) return { to: "conflict" };
  if (error.kind === "not_found") return { to: "gone", message: toasts.gone };
  if (error.kind === "permission") {
    return { to: "toast", message: toasts.forbidden, retry: false };
  }
  if (error.kind === "rate_limited") {
    const seconds = error.retryAfter ?? 0;
    const message = fillTemplate(toasts.rateLimited, { seconds });
    return { to: "toast", message, seconds, retry: false };
  }
  const cause = causeWords(error, words);
  const message = fillTemplate(toasts[FAILED[kind]], { cause });
  return { to: "toast", message, retry: true };
}
// Where a refused J13 write shows (J13 §7, §8): messages under the fields, the conflict banner, the gone toast, or a toast with Retry.
