import { sendIsHeld } from "@/lib/external-sends";
import { fillTemplate, formatEither } from "@/lib/format";

import type { AgentRun } from "../schemas/agent-run-schema";
import type { ActionAccess } from "./action-access";
import type { ReplyWords } from "./reply-words";

export type RunDecision = "approve" | "reject";

export function runActionAccess(
  run: AgentRun,
  action: RunDecision,
  words: ReplyWords["actions"],
): ActionAccess {
  const approval = run.release?.approval;
  if (!approval) return { allowed: false, reason: undefined };
  if (action === "approve" && run.draft && sendIsHeld(run.draft.kind)) {
    return { allowed: false, reason: words.sendHeld };
  }
  const allowed = approval.allowed_actions.includes(action);
  const held = approval.withheld_actions.find((each) => each.action === action);
  if (allowed || !held) return { allowed, reason: undefined };
  if (held.code === "missing_capability" && held.required_roles.length) {
    const roles = formatEither(held.required_roles);
    return { allowed, reason: fillTemplate(words.needsRoles, { roles }) };
  }
  return { allowed, reason: held.reason };
}
// Whether F3 may approve or reject now and why not (F3 §7): the approval's own answer, and no external send while O6 cannot confirm it.
