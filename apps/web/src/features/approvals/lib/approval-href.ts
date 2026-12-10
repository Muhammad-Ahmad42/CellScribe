import type { Capability } from "@/config/capabilities";
import { targetHref } from "@/lib/navigation";

import type { Approval } from "../schemas/approval-schema";
import { APPROVAL_TYPES } from "./approval-types";

export function reviewHref(
  item: Approval,
  workspaceId: string | null,
  can: (capability: Capability) => boolean,
): string | null {
  if (!can(APPROVAL_TYPES[item.subject_type].view)) return null;
  const query = { ...item.target.query, from: "approvals" };
  return targetHref({ ...item.target, query }, workspaceId);
}
// Where Review and an item's title lead (E7 §4.2): the item's page with ?from=approvals where its entry takes it, or none without its view.
