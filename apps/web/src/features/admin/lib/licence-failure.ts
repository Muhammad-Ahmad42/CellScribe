import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";

import type { LicenceWords } from "./licence-words";

export type LicenceFailure =
  | { to: "line"; message: string }
  | { to: "toast"; message: string; seconds?: number; retry: boolean };

const REFUSALS = [
  ["licence-malformed", "malformed"],
  ["licence-signature-invalid", "signatureInvalid"],
  ["licence-wrong-organisation", "wrongOrganisation"],
  ["licence-older", "older"],
] as const;

function lineOf(error: AppError, words: LicenceWords): string | null {
  const found = REFUSALS.find(([part]) => error.type?.endsWith(part));
  if (found) return words.refusals[found[1]];
  if (error.status === 413) return words.rules.tooLarge;
  return error.status === 415 ? words.rules.wrongType : null;
}

export function licenceFailureOf(
  error: AppError,
  words: LicenceWords,
): LicenceFailure {
  const message = lineOf(error, words);
  if (message) return { to: "line", message };
  if (error.kind === "rate_limited") {
    const seconds = error.retryAfter ?? 0;
    const text = fillTemplate(words.toasts.rateLimited, { seconds });
    return { to: "toast", message: text, seconds, retry: false };
  }
  return { to: "toast", message: words.toasts.failed, retry: true };
}
// Where a refused J19 install shows (J19 §8): the line under the Dropzone for a refusal, else an alert toast.
