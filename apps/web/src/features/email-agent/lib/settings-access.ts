import type { components } from "@cellscribe/contracts";

type WithheldAction = components["schemas"]["WithheldAction"];

interface Gated {
  allowed_actions?: readonly string[];
  withheld_actions: readonly WithheldAction[];
}

export interface EditAccess {
  allowed: boolean;
  reason?: string;
}

export function editAccess(item: Gated | null, action = "edit"): EditAccess {
  if (!item) return { allowed: false };
  const withheld = item.withheld_actions.find((each) => each.action === action);
  const allowed = item.allowed_actions
    ? item.allowed_actions.includes(action)
    : !withheld;
  return { allowed, reason: allowed ? undefined : withheld?.reason };
}
// Whether a J10 part may be changed, as the API reports it (06 §8, 0009 · C13): its allowed action, else the withheld reason.
