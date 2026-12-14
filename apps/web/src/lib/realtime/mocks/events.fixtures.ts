import type { LiveEvent } from "../schemas/live-event-schema";

export type MockStreamStep =
  { kind: "event"; event: LiveEvent } | { kind: "drop" } | { kind: "restore" };

const APPROVAL_ID = "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01";
const MEMBERSHIP_ID = "019a6f22-4b1d-7c58-9e03-7d2a5f8c1b46";
const NOTIFICATION_ID = "019a8d07-3c6e-7a92-8f41-5b0e2c7d9a13";

const event = (
  type: LiveEvent["type"],
  resource_type: string | null,
  resource_id: string | null,
  version: string | null,
): MockStreamStep => ({
  kind: "event",
  event: { type, resource_type, resource_id, version },
});

export const eventsFixtures = {
  approvalRequested: event("approval.requested", "approval", APPROVAL_ID, null),
  approvalDecided: event("approval.decided", "approval", APPROVAL_ID, null),
  membershipChanged: event(
    "membership.changed",
    "membership",
    MEMBERSHIP_ID,
    "3",
  ),
  notificationCreated: event(
    "notification.created",
    "notification",
    NOTIFICATION_ID,
    "1",
  ),
  notificationRead: event(
    "notification.read",
    "notification",
    NOTIFICATION_ID,
    "2",
  ),
  reset: event("reset", null, null, null),
  streamDropped: { kind: "drop" },
  streamRestored: { kind: "restore" },
} satisfies Record<string, MockStreamStep>;

export type EventsFixture = keyof typeof eventsFixtures;

export const EVENTS_FIXTURE_NAMES = Object.keys(
  eventsFixtures,
) as readonly EventsFixture[];

const RUN_ID = "019a8c3a-4e65-7f76-b087-c19daebfc005";
const LOAD_ID = "019a8c39-5f76-7087-9198-d2a3b4c5d6e7";
const ISSUE_ID = "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01";
const REPORT_ID = "019a8c5a-1b32-7c43-8d54-9e65af7b8c90";
const REPLY_ID = "019a8d12-4a5b-7c6d-8e7f-9a0b1c2d3e04";
const AGENT_RUN_ID = "019a8d28-9c0d-7e1f-8a2b-3c4d5e6f7a01";
const WORKSPACE_ID = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";

export const screenEventsFixtures = {
  jobProgress: event("job.progress", "run", RUN_ID, "4"),
  auditCheckProgress: event("job.progress", "audit_chain", WORKSPACE_ID, null),
  reportJobProgress: event("job.progress", "report", REPORT_ID, null),
  loadFailed: event("load.failed", "load", LOAD_ID, "2"),
  issueCreated: event("issue.created", "run", RUN_ID, "14"),
  causeLabelled: event("cause.labelled", "cause", ISSUE_ID, null),
  reportReady: event("report.ready", "report", REPORT_ID, "1"),
  reportSent: event("report.sent", "report", REPORT_ID, "2"),
  replyUpdated: event("reply.updated", "reply", REPLY_ID, "2"),
  replySent: event("reply.sent", "reply", REPLY_ID, "3"),
  agentRunUpdated: event("agent_run.updated", "agent_run", AGENT_RUN_ID, null),
  quarantineChanged: event(
    "quarantine.changed",
    "email",
    "019a8d26-7a8b-7c9d-8e0f-1a2b3c4d5e01",
    null,
  ),
} satisfies Record<string, MockStreamStep>;
// The mock stream's steps (C1 §6, §8): frame events, a reset, the stream dropping and back, and the batch 3.1 screens' events.
