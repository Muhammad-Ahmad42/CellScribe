import { causeLine } from "@/components/feedback/access-words";
import { type AppError, needsFreshCheck } from "@/lib/errors";
import { fillTemplate, type TemplateValues } from "@/lib/format";
import type { ToastTone } from "@/lib/toasts";

import type { UsersPageWords } from "./users-words";

export type UsersAction = "deactivate" | "reactivate" | "resend" | "withdraw";

export type WriteFailure = {
  tone: ToastTone;
  message: string;
  next: "retry" | "reload" | "refreshAccess" | "verify" | "none";
};

export function writeFailure(
  words: UsersPageWords,
  action: UsersAction,
  error: AppError,
  values: TemplateValues,
): WriteFailure {
  if (needsFreshCheck(error)) {
    return { tone: "alert", message: words.failed.mfa, next: "verify" };
  }
  if (error.kind === "conflict" || error.kind === "not_found") {
    const message = fillTemplate(words.changed[action], values);
    return { tone: "status", message, next: "reload" };
  }
  if (error.kind === "permission") {
    const message = words.failed.forbidden;
    return { tone: "alert", message, next: "refreshAccess" };
  }
  if (error.kind === "rate_limited") {
    return { tone: "alert", message: causeLine(error, words), next: "none" };
  }
  const cause = causeLine(error, words);
  const message = fillTemplate(words.failed[action], { ...values, cause });
  return { tone: "alert", message, next: "retry" };
}
// What a failed J3 write says and does next (J3 §7): 409 says the list is up to date and reloads, 403 refreshes access, others retry.
