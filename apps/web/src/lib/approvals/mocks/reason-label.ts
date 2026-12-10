import { type ApprovalSubjectType, reasonsFor } from "../reject-reasons";
import { approvalReasonsFixtures } from "./approval-reasons.fixtures";

export function reasonLabelOf(type: ApprovalSubjectType, code: string): string {
  const reasons = reasonsFor(approvalReasonsFixtures.v1, type) ?? [];
  return reasons.find((reason) => reason.code === code)?.short ?? code;
}
// Mock only: a reject reason's short label for a subject type, from O7's reason fixtures, as the API builds reason_label.
