import type { QuarantinedEmail } from "../schemas/quarantine-schema";
import type { QuarantineWords } from "./quarantine-words";

export type HeldAction = QuarantinedEmail["allowed_actions"][number];

export interface HeldAccess {
  allowed: boolean;
  reason: string | undefined;
}

export function heldAccess(
  email: QuarantinedEmail,
  action: HeldAction,
  words: QuarantineWords["actions"],
): HeldAccess {
  const infected = email.attachments.some(
    ({ verdict }) => verdict === "infected",
  );
  if (action === "release" && infected) {
    return { allowed: false, reason: words.infectedReason };
  }
  if (
    action === "allow_sender" &&
    email.checks.authentication.result === "failed"
  ) {
    return { allowed: false, reason: words.unauthenticatedReason };
  }
  const allowed = email.allowed_actions.includes(action);
  if (allowed) return { allowed, reason: undefined };
  const held = email.withheld_actions.find((each) => each.action === action);
  if (held?.code === "infected_attachment") {
    return { allowed, reason: words.infectedReason };
  }
  if (action === "allow_sender" && email.sender_allowed) {
    return { allowed, reason: words.allowedReason };
  }
  return { allowed, reason: held?.reason ?? words.noReason };
}
// Whether F7 may take an action on a held email and why not (F7 §8): the API's answer, and the words for an infected file.
