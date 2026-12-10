import type {
  Integration,
  IntegrationKindOption,
} from "../schemas/integrations-schema";

export const kindOptions: IntegrationKindOption[] = [
  {
    kind: "servicenow",
    category: "ticketing",
    label: "ServiceNow",
    fields: [
      { key: "address", label: "Instance address", secret: false },
      { key: "client_id", label: "Client ID", secret: false },
      { key: "secret", label: "Client secret", secret: true },
    ],
  },
  {
    kind: "jira_service_management",
    category: "ticketing",
    label: "Jira Service Management",
    fields: [
      { key: "address", label: "Site address", secret: false },
      { key: "account", label: "Account email", secret: false },
      { key: "secret", label: "API token", secret: true },
    ],
  },
  {
    kind: "other_ticketing",
    category: "ticketing",
    label: "Other ticketing tool",
    fields: [{ key: "address", label: "Ticket email address", secret: false }],
  },
  {
    kind: "microsoft_teams",
    category: "chat",
    label: "Microsoft Teams",
    fields: [
      { key: "client_id", label: "App ID", secret: false },
      { key: "channel", label: "Channel", secret: false },
      { key: "secret", label: "App secret", secret: true },
    ],
  },
  {
    kind: "slack",
    category: "chat",
    label: "Slack",
    fields: [
      { key: "channel", label: "Channel", secret: false },
      { key: "secret", label: "Bot token", secret: true },
    ],
  },
];

type Base = Partial<Integration> &
  Pick<Integration, "id" | "kind" | "category" | "name">;

function row(base: Base): Integration {
  return {
    status: "connected",
    last_tested_at: "2026-11-20T03:02:00Z",
    last_failure: null,
    secret_set: true,
    allowed_actions: ["test"],
    withheld_actions: [],
    ...base,
  };
}

const servicenow = row({
  id: "019a8c10-0000-7000-8000-000000000001",
  kind: "servicenow",
  category: "ticketing",
  name: "North region ServiceNow",
});

const jira = row({
  id: "019a8c10-0000-7000-8000-000000000002",
  kind: "jira_service_management",
  category: "ticketing",
  name: "Transport team Jira",
  status: "not_tested",
  last_tested_at: null,
});

const teams = row({
  id: "019a8c10-0000-7000-8000-000000000003",
  kind: "microsoft_teams",
  category: "chat",
  name: "RAN operations on Teams",
});

const slack = row({
  id: "019a8c10-0000-7000-8000-000000000004",
  kind: "slack",
  category: "chat",
  name: "Field alerts on Slack",
  last_tested_at: "2026-11-19T11:40:00Z",
});

export const integrationsSample: Integration[] = [
  servicenow,
  jira,
  teams,
  slack,
];

export const integrationsEmpty: Integration[] = [];

export const integrationsNeedsAttention: Integration[] = [
  {
    ...servicenow,
    status: "needs_attention",
    last_failure:
      "North region ServiceNow didn't answer. The client secret was refused.",
  },
  jira,
  teams,
  slack,
];

export const integrationTestFailure =
  "The address did not answer in 10 seconds.";
// Mock only: J15's kind options with their fields, the sample connections, none, and one that needs attention.
