import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";

import type { AgentSettingsWords } from "./agent-settings-words";

export type SettingsBanner = "changed" | "mfa" | "failed" | "timeout";

export type SettingsFailure =
  | { to: "banner"; banner: SettingsBanner }
  | { to: "toast"; message: string; seconds?: number; denied: boolean }
  | { to: "fields" };

const MFA_TYPE = "/problems/mfa-required";

export const hasFields = (error: AppError) =>
  Object.keys(error.fields).length > 0;

export function settingsFailureOf(
  error: AppError,
  words: AgentSettingsWords["form"],
): SettingsFailure {
  if (error.status === 412) return { to: "banner", banner: "changed" };
  if (error.type === MFA_TYPE) return { to: "banner", banner: "mfa" };
  if (error.kind === "permission") {
    return { to: "toast", message: words.forbidden, denied: true };
  }
  if (error.kind === "rate_limited") {
    const seconds = error.retryAfter ?? 30;
    const message = fillTemplate(words.rateLimited, { seconds });
    return { to: "toast", message, seconds, denied: false };
  }
  if (hasFields(error)) return { to: "fields" };
  if (error.cause === "timeout") return { to: "banner", banner: "timeout" };
  return { to: "banner", banner: "failed" };
}
// Where a failed J10 save shows (J10 §8): 412 and mfa-required as banners, 403 and 429 as toasts, field errors under fields, else a banner.
