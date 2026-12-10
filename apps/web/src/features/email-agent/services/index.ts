export { repliesService } from "@/features/email-agent/services/replies-service.mock";
export type {
  RepliesService,
  ReplyRead,
} from "@/features/email-agent/services/replies-service";
export { jobsService } from "@/features/email-agent/services/jobs-service.mock";
export type { JobsService } from "@/features/email-agent/services/jobs-service";
export { emailsService } from "@/features/email-agent/services/emails-service.mock";
export type {
  EmailFilters,
  EmailsService,
} from "@/features/email-agent/services/emails-service";
export { mailboxesService } from "@/features/email-agent/services/mailboxes-service.mock";
export type { MailboxesService } from "@/features/email-agent/services/mailboxes-service";
export { emailSummaryService } from "@/features/email-agent/services/email-summary-service.mock";
export type { EmailSummaryService } from "@/features/email-agent/services/email-summary-service";
export { agentRunsService } from "@/features/email-agent/services/agent-runs-service.mock";
export type { AgentRunsService } from "@/features/email-agent/services/agent-runs-service";
export { auditService } from "@/features/email-agent/services/audit-service.mock";
export type { AuditService } from "@/features/email-agent/services/audit-service";
export { quarantineService } from "@/features/email-agent/services/quarantine-service.mock";
export type { QuarantineService } from "@/features/email-agent/services/quarantine-service";
export { complaintsService } from "@/features/email-agent/services/complaints-service.mock";
export type { ComplaintsService } from "@/features/email-agent/services/complaints-service";
export { agentSettingsService } from "@/features/email-agent/services/agent-settings-service.mock";
export { approversService } from "@/features/email-agent/services/approvers-service.mock";
export { senderAllowlistService } from "@/features/email-agent/services/sender-allowlist-service.mock";
export { fileRulesService } from "@/features/email-agent/services/file-rules-service.mock";
// Picks the replies service the build names (06 §7): the mock here, swapped for its .http twin by the live build's alias.
