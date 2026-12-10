import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import type { ToastInput } from "@/lib/toasts";

import type { PreferencesWords } from "./notification-preferences-words";

export type SaveBanner = "saveFailed" | "saveTimeout" | "forbidden";

export type SaveFailure =
  { form: "banner"; banner: SaveBanner } | { form: "toast"; toast: ToastInput };

export function saveFailureOf(
  error: AppError,
  words: PreferencesWords,
): SaveFailure {
  if (error.kind === "rate_limited") {
    const seconds = String(error.retryAfter ?? 30);
    const message = fillTemplate(words.rateLimited, { seconds });
    const retryAfter = error.retryAfter ?? undefined;
    return { form: "toast", toast: { tone: "alert", message, retryAfter } };
  }
  if (error.kind === "permission")
    return { form: "banner", banner: "forbidden" };
  if (error.cause === "timeout")
    return { form: "banner", banner: "saveTimeout" };
  return { form: "banner", banner: "saveFailed" };
}
// J2's failed save (J2 §8): the alert toast for a 429, else the critical banner for a 403, a time-out or any other failure.
