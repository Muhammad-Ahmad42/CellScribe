import { sendIsHeld } from "@/lib/external-sends";

import type { Approval } from "../schemas/approval-schema";
import type { ApprovalWords } from "./approval-words";

export interface ItemAccess {
  allowed: boolean;
  reason: string | undefined;
}

export function itemAccess(
  item: Approval,
  action: "approve" | "reject",
  words: ApprovalWords["card"],
): ItemAccess {
  if (action === "approve" && sendIsHeld(item.subject_type)) {
    return { allowed: false, reason: words.sendHeld };
  }
  const withheld = item.withheld_actions.find((each) => each.action === action);
  return {
    allowed: item.allowed_actions.includes(action),
    reason: withheld?.reason,
  };
}
// Whether a card's Approve or Reject can be pressed and why not (E7 §4.2, §7): the API's answer, and an external send held until O6.
