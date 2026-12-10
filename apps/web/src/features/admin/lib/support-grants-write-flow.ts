import { causeLine } from "@/components/feedback/access-words";
import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import type { ToastTone } from "@/lib/toasts";

import type { ServiceHealthWords } from "./service-health-words";

export const MFA_REQUIRED = "/problems/mfa-required";

export type SupportWrite = "grant" | "extend" | "end";

export type SupportFailure = {
  tone: ToastTone;
  message: string | null;
  next: "retry" | "reload" | "refreshAccess" | "mfa" | "shorter" | "fields";
};

type Words = Pick<ServiceHealthWords, "toasts" | "cause">;

const FAILED = {
  grant: "grantFailed",
  extend: "extendFailed",
  end: "endFailed",
} as const;

function conflict(action: SupportWrite, error: AppError, words: Words) {
  if (error.status === 412) return words.toasts.changed;
  if (action === "grant") return words.toasts.exists;
  return words.toasts.alreadyEnded;
}

export function supportFailure(
  action: SupportWrite,
  error: AppError,
  words: Words,
  name: string,
): SupportFailure {
  const { toasts } = words;
  if (error.type === MFA_REQUIRED) {
    return { tone: "status", message: null, next: "mfa" };
  }
  if (error.kind === "validation") {
    return action === "extend"
      ? { tone: "status", message: null, next: "shorter" }
      : { tone: "status", message: null, next: "fields" };
  }
  if (error.kind === "conflict" || error.kind === "not_found") {
    const template = conflict(action, error, words);
    return {
      tone: "status",
      message: fillTemplate(template, { name }),
      next: "reload",
    };
  }
  if (error.kind === "permission") {
    return { tone: "alert", message: toasts.forbidden, next: "refreshAccess" };
  }
  const cause = causeLine(error, words);
  if (error.kind === "rate_limited") {
    return { tone: "alert", message: cause, next: "reload" };
  }
  const message = fillTemplate(toasts[FAILED[action]], { name, cause });
  return { tone: "alert", message, next: "retry" };
}
// What a failed J21 write says and does next (J21 §7): the fresh check, field messages, 409 and 412, 403, 429, or Retry; never the access.
