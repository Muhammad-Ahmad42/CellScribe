import { type AppError, errorCause } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";

export interface FailureWords {
  failed: string;
  timeout: string;
  rateLimited: string;
  conflict?: string;
}

export type WriteFailure =
  | { to: "fields"; fields: Record<string, string>; otherwise: string }
  | { to: "banner"; tone: "critical" | "warning"; message: string }
  | { to: "toast"; message: string };

function firstMessages(fields: Record<string, string[]>) {
  const messages = Object.entries(fields).flatMap(([name, found]) =>
    found[0] ? [[name, found[0]] as const] : [],
  );
  return Object.fromEntries(messages);
}

export function failureOf(error: AppError, words: FailureWords): WriteFailure {
  if (Object.keys(error.fields).length > 0) {
    const fields = firstMessages(error.fields);
    return { to: "fields", fields, otherwise: words.failed };
  }
  if (error.status === 412 && words.conflict) {
    return { to: "banner", tone: "warning", message: words.conflict };
  }
  if (error.kind === "rate_limited") {
    const seconds = String(error.retryAfter ?? 0);
    return {
      to: "toast",
      message: fillTemplate(words.rateLimited, { seconds }),
    };
  }
  const message =
    errorCause(error) === "timeout" ? words.timeout : words.failed;
  return { to: "banner", tone: "critical", message };
}
// What a refused save or creation shows (B2 §7, B3 §7): server fields, a conflict, a rate limit, a time-out or a failure.
