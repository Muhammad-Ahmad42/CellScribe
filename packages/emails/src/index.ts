export { renderEmail, type EmailTemplate, type RenderedEmail } from "./render-email.tsx";
export { invitationTemplate, InvitationEmail, type InvitationEmailProps, type InvitationVariant } from "../emails/invitation.tsx";
export { approvalRequestTemplate, ApprovalRequestEmail, type ApprovalItem, type ApprovalItemType, type ApprovalReason, type ApprovalRequestEmailProps } from "../emails/approval-request.tsx";
export { quarantineNoticeTemplate, QuarantineNoticeEmail, type HeldEmail, type HeldRow, type QuarantineDigest, type QuarantineNoticeEmailProps, type QuarantineReason } from "../emails/quarantine-notice.tsx";
export { kpiAlertTemplate, KpiAlertEmail, type KpiAlertEmailProps, type KpiAlertDirection, type KpiAlertLink } from "../emails/kpi-alert.tsx";
export { serviceAlertTemplate, ServiceAlertEmail, type ServiceAlertEmailProps, type ServiceAlert, type ServiceAlertAudience, type RejectedRow } from "../emails/service-alert.tsx";
export { verifyEmailTemplate, VerifyEmail, type VerifyEmailProps } from "../emails/verify-email.tsx";
export { passwordResetTemplate, PasswordResetEmail, type PasswordResetEmailProps } from "../emails/password-reset.tsx";
export { scheduledReportTemplate, ScheduledReportEmail, type ScheduledReportEmailProps } from "../emails/scheduled-report.tsx";
export type { ReportIssue, ReportKind, ReportPartial, ReportSchedule, ReportScope } from "./scheduled-report-types.ts";
export { agentReplyTemplate, AgentReplyEmail, type AgentReplyProps, type AnalysisReply, type KpiReport, type ReplyAttachment, type ReplyWhy, type TopIssue } from "../emails/agent-reply.tsx";
export { clarifyingQuestionTemplate, ClarifyingQuestionEmail, type ClarifyingQuestionProps, type EmailType } from "../emails/clarifying-question.tsx";
// The emails package's public surface for the API: each template, its props type and renderEmail.
