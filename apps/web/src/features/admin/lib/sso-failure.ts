import {
  causeLine,
  type PartErrorWords,
} from "@/components/feedback/access-words";
import type { AppError } from "@/lib/errors";
import { needsFreshCheck } from "@/lib/errors/fresh-check";
import { displayName } from "@/lib/format";

import type { SsoWords } from "./sso-words";

export const NOT_TESTED = "/problems/sso-not-tested";

export type SsoFailure =
  | { to: "fresh" }
  | { to: "fields"; fields: { path: string; message: string }[] }
  | { to: "banner"; message: string; refresh: boolean }
  | { to: "toast"; message: string; seconds: number | null; retry: boolean };

function fieldsOf(error: AppError) {
  return Object.entries(error.fields).flatMap(([path, messages]) => {
    const [message] = messages;
    return message ? [{ path, message: displayName(message) }] : [];
  });
}

export function ssoFailureOf(
  error: AppError,
  words: SsoWords,
  access: PartErrorWords,
): SsoFailure {
  if (needsFreshCheck(error)) return { to: "fresh" };
  const fields = fieldsOf(error);
  if (error.kind === "validation" && fields.length) {
    return { to: "fields", fields };
  }
  const { banners, toasts } = words;
  if (error.type === NOT_TESTED) {
    return { to: "banner", message: banners.notTested, refresh: false };
  }
  if (error.kind === "conflict") {
    return { to: "banner", message: banners.changed, refresh: true };
  }
  if (error.kind === "rate_limited") {
    const message = causeLine(error, access);
    return { to: "toast", message, seconds: error.retryAfter, retry: false };
  }
  const message = toasts.saveFailed;
  return { to: "toast", message, seconds: null, retry: true };
}
// What a refused J5 save says and does next (J5 §7, §8): fresh check, field messages, not tested, changed, 429, or Retry.
