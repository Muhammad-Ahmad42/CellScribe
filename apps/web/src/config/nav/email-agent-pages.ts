import { inWorkspace } from "./nav-builders";
import type { PageSpec } from "./nav-types";

const page = (
  path: `/${string}`,
  capability: Parameters<typeof inWorkspace>[2],
  extra: Parameters<typeof inWorkspace>[3] = {},
) => inWorkspace(`/email-agent${path}`, "emailAgent", capability, extra);

export const EMAIL_AGENT_PAGES = {
  "emailAgent.overview": inWorkspace(
    "/email-agent",
    "emailAgent",
    "threads.read",
    { rail: { group: "work", order: 3, icon: "mail" } },
  ),
  "emailAgent.emails": page("/emails", "threads.read", {
    query: ["type", "state", "day"],
  }),
  "emailAgent.emailRun": page("/emails/[emailId]", "agent_runs.read", {
    crumbs: ["emailAgent.overview", "emailAgent.emails"],
    query: ["from"],
  }),
  "emailAgent.jobs": page("/jobs", "jobs.read"),
  "emailAgent.reply": page("/replies/[replyId]", "replies.read", {
    crumbs: ["emailAgent.overview", "approvals.queue"],
    query: ["figure", "from"],
  }),
  "emailAgent.replies": page("/replies", "replies.read", {
    query: ["release", "kind", "day"],
  }),
  "emailAgent.quarantine": page("/quarantine", "quarantine.read", {
    query: ["email"],
  }),
  "emailAgent.complaints": page("/complaints", "complaints.read", {
    crumbs: ["emailAgent.overview"],
    query: ["complaint"],
  }),
} satisfies Record<string, PageSpec>;
// The email agent pages of 06b F: F1 to F8; F3 and F5 carry the crumbs their boards draw.
