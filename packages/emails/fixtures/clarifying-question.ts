import type { ClarifyingQuestionProps } from "../emails/clarifying-question.tsx";

const northCluster: ClarifyingQuestionProps = {
  workspaceId: "ws-north",
  workspace: { name: "North region", timeZone: "Asia/Riyadh" },
  originalSubject: "Can you check the north cluster?",
  receivedAt: "2026-11-18T04:50:00Z",
  deadline: "2026-11-19T04:51:00Z",
  leadingType: "analysis_request",
  secondType: null,
  link: null,
};

export const clarifyingQuestionFixtures = {
  northCluster,
  memberSender: { ...northCluster, link: "https://app.cellscribe.example/w/ws-north/email-agent/emails/eml-0750" },
  twoTypes: {
    ...northCluster,
    originalSubject: "Week 46 figures",
    receivedAt: "2026-11-18T04:20:00Z",
    deadline: "2026-11-19T04:21:00Z",
    leadingType: "scheduled_kpi_report",
    secondType: "management_request",
  },
  noDeadline: { ...northCluster, deadline: null },
} satisfies Record<string, ClarifyingQuestionProps>;
// M7 clarifying question fixtures: one type, a member sender with the link, two types and no deadline.
