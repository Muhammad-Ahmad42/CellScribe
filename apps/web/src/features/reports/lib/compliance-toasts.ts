import {
  type AccessWords,
  causeLine,
} from "@/components/feedback/access-words";
import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import type { ToastInput } from "@/lib/toasts";

import type { ComplianceWords } from "./compliance-words";

type Links = { view: () => void; retry: () => void };

export function submitFailure(
  error: AppError,
  words: ComplianceWords,
  access: AccessWords,
  retry: () => void,
): ToastInput {
  const { toasts } = words;
  if (error.status === 409)
    return { tone: "status", message: toasts.submitTaken };
  const cause = causeLine(error, access);
  return {
    tone: "alert",
    message: fillTemplate(toasts.submitFailed, { cause }),
    action: { label: words.retry, onAct: retry },
    ...(error.retryAfter ? { retryAfter: error.retryAfter } : {}),
  };
}

export function decisionFailure(
  error: AppError,
  words: ComplianceWords,
  access: AccessWords,
  links: Links,
): ToastInput | null {
  const { toasts } = words;
  const object = toasts.object;
  if (error.status === 409)
    return {
      tone: "status",
      message: fillTemplate(toasts.decideTaken, { object }),
    };
  if (error.kind === "permission")
    return {
      tone: "alert",
      message: fillTemplate(toasts.decideForbidden, { object }),
    };
  if (error.status === 412 || error.status === 404) return null;
  const cause = causeLine(error, access);
  return {
    tone: "alert",
    message: fillTemplate(toasts.decideFailed, { object, cause }),
    action: { label: words.retry, onAct: links.retry },
  };
}

export const successToast = (
  template: string,
  label: string,
  words: ComplianceWords,
  view: () => void,
): ToastInput => ({
  tone: "status",
  message: fillTemplate(template, { label }),
  action: { label: words.toasts.viewApprovals, onAct: view },
});
// G3's toasts (G3 §7): sent for approval or approved with View in approvals; 409, 403 and failed writes with their cause and Retry.
