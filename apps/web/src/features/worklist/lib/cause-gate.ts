import type { AppError } from "@/lib/errors";

import type { CauseFeedbackWords } from "./cause-feedback-words";
import type { CauseForm } from "../hooks/use-cause-feedback";
import { fillTemplate } from "@/lib/format";
import type { Issue, IssueCause } from "./worklist-types";

export type CauseGate = {
  allowed: boolean;
  reason?: string;
  superseded: boolean;
};

export function causeGate(
  issue: Issue,
  cause: IssueCause,
  form: CauseForm,
  error: AppError | null,
  own: CauseFeedbackWords,
): CauseGate {
  const action = form === "check" ? "accept" : "reject";
  const superseded =
    issue.run.state === "superseded" || error?.kind === "conflict";
  const withheld = cause.withheld_actions.find(
    (item) => item.action === action,
  );
  const refused = error?.kind === "permission";
  const roles = error?.requiredRoles.join(own.banners.rolesJoin) ?? "";
  const refusal = roles
    ? fillTemplate(own.banners.needsRoles, { roles })
    : own.banners.forbidden;
  if (superseded)
    return { allowed: false, reason: own.banners.superseded, superseded };
  if (refused) return { allowed: false, reason: refusal, superseded };
  const open = cause.allowed_actions.includes(action);
  return {
    allowed: open,
    reason: open ? undefined : withheld?.reason,
    superseded,
  };
}
// Whether O8 may save (O8 §7, §8): the cause's allowed action, a replaced issue, or a refusal the API just gave, each with its reason.
