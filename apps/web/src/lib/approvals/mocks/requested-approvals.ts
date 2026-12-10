import type { components } from "@cellscribe/contracts";

type Approval = components["schemas"]["Approval"];

export type OfferedApproval = Pick<
  Approval,
  | "id"
  | "subject_type"
  | "title"
  | "label"
  | "requested_at"
  | "why"
  | "approver_label"
  | "target"
  | "content_hash"
  | "detail"
>;

const offered = new Map<string, OfferedApproval>();

export function offerMockApproval(item: OfferedApproval) {
  offered.set(item.id, structuredClone(item));
}

export const offeredMockApproval = (id: string): OfferedApproval | null => {
  const item = offered.get(id);
  return item ? structuredClone(item) : null;
};

export const clearOfferedApprovals = () => offered.clear();
// Mock only: an approval another feature's mock asks for (F8's complaint reply), so E7's mock can list it under Waiting for others.
