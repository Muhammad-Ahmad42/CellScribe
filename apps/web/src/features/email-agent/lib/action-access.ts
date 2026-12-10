import { sendIsHeld } from "@/lib/external-sends";
import { fillTemplate, formatEither } from "@/lib/format";

import type { Reply } from "../schemas/reply-schema";
import type { ReplyWords } from "./reply-words";

export type ReplyAction = "approve" | "reject" | "edit";

export interface ActionAccess {
  allowed: boolean;
  reason: string | undefined;
}

export function actionAccess(
  reply: Reply,
  action: ReplyAction,
  words: ReplyWords["actions"],
): ActionAccess {
  if (action === "approve" && sendIsHeld(reply.kind)) {
    return { allowed: false, reason: words.sendHeld };
  }
  const allowed = reply.allowed_actions.includes(action);
  const held = reply.withheld_actions.find((each) => each.action === action);
  if (allowed || !held) return { allowed, reason: undefined };
  if (held.code === "missing_capability" && held.required_roles.length) {
    const roles = formatEither(held.required_roles);
    return { allowed, reason: fillTemplate(words.needsRoles, { roles }) };
  }
  return { allowed, reason: held.reason };
}
// Whether F5 may take an action now and why not (F5 §7): the API's answer, and no external send while O6 cannot confirm it.
