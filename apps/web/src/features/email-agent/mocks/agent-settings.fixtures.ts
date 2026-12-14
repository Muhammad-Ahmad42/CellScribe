import type {
  AgentSettings,
  ReleaseRule,
} from "../schemas/agent-settings-schema";

const OPTIMISATION = {
  id: "019a6f40-5e6f-7a8b-9c0d-1e2f3a4b5c61",
  name: "Optimisation team",
};

const LIST_OPTIONS = [
  OPTIMISATION,
  { id: "019a6f40-5e6f-7a8b-9c0d-1e2f3a4b5c62", name: "RAN optimisation" },
  { id: "019a6f40-5e6f-7a8b-9c0d-1e2f3a4b5c63", name: "Transport team" },
];

const HAND_OVER = "Hands it to a person";

export const SEND_LABELS = {
  kpi_report: [
    "Replies on its own to the approved internal list",
    "Waits for a reviewer, then replies to the approved internal list",
  ],
  analysis_request: [
    "Replies on its own to the internal sender",
    "Waits for a reviewer, then replies to the internal sender",
  ],
} as const;

const sendRule = (
  email_type: keyof typeof SEND_LABELS,
  reviewer_first: boolean,
): ReleaseRule => ({
  email_type,
  rule: "send",
  reviewer_first,
  rule_label: SEND_LABELS[email_type][reviewer_first ? 1 : 0],
  editable: true,
});

const fixed = (
  email_type: ReleaseRule["email_type"],
  rule: ReleaseRule["rule"],
  rule_label: string,
): ReleaseRule => ({
  email_type,
  rule,
  reviewer_first: false,
  rule_label,
  editable: false,
});

function rules(reviewerFirst: boolean): ReleaseRule[] {
  return [
    sendRule("kpi_report", reviewerFirst),
    sendRule("analysis_request", false),
    fixed("complaint", "approve", "Drafts a reply; a named approver decides"),
    fixed("alarm_notice", "hand_over", HAND_OVER),
    fixed("change_completed", "hand_over", HAND_OVER),
    fixed("management_request", "hand_over", HAND_OVER),
    fixed(
      "unknown",
      "quarantine",
      "Holds it in quarantine; the workspace admin decides",
    ),
  ];
}

const northRegion: AgentSettings = {
  autonomy: "advise",
  confidence_floor_pct: 70,
  release_rules: rules(false),
  kpi_report_list: OPTIMISATION,
  list_options: LIST_OPTIONS,
  inside_domains: ["operator.example"],
  version: 7,
  allowed_actions: ["edit"],
  withheld_actions: [],
};

export const agentSettingsFixtures = {
  northRegion,
  observe: { ...northRegion, autonomy: "observe" },
  actWithApproval: { ...northRegion, autonomy: "act_with_approval" },
  reviewerFirst: { ...northRegion, release_rules: rules(true) },
} satisfies Record<string, AgentSettings>;
// Mock only: North region's agent settings (J10 §6), at Advise with a 70% floor, and the Observe, V1 and reviewer-first variants.
