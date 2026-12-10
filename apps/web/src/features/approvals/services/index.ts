export { approvalsService } from "@/features/approvals/services/approvals-service.mock";
export type {
  ApprovalListQuery,
  ApprovalsService,
} from "@/features/approvals/services/approvals-service";
export { approvalRulesService } from "@/features/approvals/services/approval-rules-service.mock";
export type { ApprovalRulesService } from "@/features/approvals/services/approval-rules-service";
// Picks the approvals services the build names (06 §7): the mocks here, swapped for their .http twins by the live build's alias.
