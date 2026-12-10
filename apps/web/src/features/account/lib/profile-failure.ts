import { type AppError, errorCause } from "@/lib/errors";
import { displayName, fillTemplate } from "@/lib/format";

import type { ProfileProblem } from "../schemas/profile-schema";
import type { ProfileWords } from "./profile-words";

export type ProfileFailure =
  | { to: "field"; message: string }
  | { to: "banner"; message: string; locked: boolean }
  | { to: "toast"; message: string; seconds: number };

export function profileFailureOf(
  error: AppError,
  words: ProfileWords,
): ProfileFailure {
  const detail = error.fields.display_name?.[0];
  if (detail) return { to: "field", message: displayName(detail) };
  if (error.kind === "rate_limited") {
    const seconds = error.retryAfter ?? 0;
    const message = fillTemplate(words.toasts.rateLimited, { seconds });
    return { to: "toast", message, seconds };
  }
  if (error.kind === "permission") {
    return { to: "banner", message: words.banners.forbidden, locked: true };
  }
  const timedOut = errorCause(error) === "timeout";
  const message = timedOut ? words.banners.timeout : words.banners.saveFailed;
  return { to: "banner", message, locked: false };
}

export function problemText(
  message: string | undefined,
  words: ProfileWords,
): string | undefined {
  if (!message) return undefined;
  const known: Record<ProfileProblem, string> = words.problems;
  return known[message as ProfileProblem] ?? message;
}
// What a refused save shows (J1 §8): a 422 under the name, a 429 toast, the 403 banner that locks the form, or the save banner.
