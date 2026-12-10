import type {
  PermissionGroup,
  PermissionRow,
  RoleTable,
} from "../schemas/roles-schema";
import { READERS, type RoleKey, rolesList, rowOf } from "./roles-grants";

const OA: readonly RoleKey[] = ["org_admin"];
const WA: readonly RoleKey[] = ["workspace_admin"];
const WA_EN: readonly RoleKey[] = ["workspace_admin", "engineer"];
const RV_MG: readonly RoleKey[] = ["reviewer", "manager"];
const EN_RV_MG: readonly RoleKey[] = ["engineer", "reviewer", "manager"];
const EVERYONE: readonly RoleKey[] = [
  ...OA,
  ...READERS,
  "field_engineer",
  "care_agent",
];

const org = (
  capability: Parameters<typeof rowOf>[0],
  label: string,
  allowed = OA,
) => rowOf(capability, label, { allowed }, true);
const ws = (
  capability: Parameters<typeof rowOf>[0],
  label: string,
  allowed: readonly RoleKey[],
  limited: Partial<Record<RoleKey, string>> = {},
) => rowOf(capability, label, { allowed, limited });
const readers = (capability: Parameters<typeof rowOf>[0], label: string) =>
  ws(capability, label, READERS);

const organisation: PermissionGroup = {
  label: "Organisation",
  rows: [
    org("organisations.manage", "Change organisation details"),
    org("workspaces.read", "See the list of workspaces"),
    org("workspaces.manage", "Create a workspace and change its time zone"),
    org("users.manage", "Invite, resend and deactivate people"),
    org("members.manage", "Give a person a role in a workspace"),
    org("roles.read", "See what each role can do", EVERYONE),
  ],
};

const data: PermissionGroup = {
  label: "Data and loads",
  rows: [
    readers("sources.read", "See data sources and their state"),
    ws("sources.manage", "Connect, test and pause a data source", WA),
    ws("files.upload", "Upload files", WA_EN),
    readers("loads.read", "See loads and data health"),
    readers("threads.read", "See emails and threads"),
    readers("quarantine.read", "See held emails"),
    ws("quarantine.release", "Release a held email", WA),
    ws("quarantine.delete", "Delete a held email", WA),
    readers("jobs.read", "See the processing queue"),
    ws("jobs.retry", "Retry a failed job", WA_EN),
    readers("kpis.read", "See the KPI catalogue and series"),
    ws("kpis.manage", "Change KPI thresholds", WA),
  ],
};

const analysis: PermissionGroup = {
  label: "Analysis and notes",
  rows: [
    readers("issues.read", "See issues, causes and episodes"),
    readers("analyses.read", "See analysis runs"),
    ws("analyses.run", "Start, cancel or retry a run", WA_EN),
    readers("fault_signatures.read", "See fault signatures"),
    readers("notes.read", "See notes and their number checks"),
    ws("notes.edit", "Edit a note", EN_RV_MG),
    ws("notes.approve", "Approve or reject a note", RV_MG),
    ws("issues.label", "Give cause feedback", EN_RV_MG),
    readers("library_actions.read", "See the action library"),
    ws("library_actions.manage", "Add, edit and retire actions", WA),
  ],
};

const complaintDecision = {
  care_agent: "when named in Email agent settings",
};

const approvals: PermissionGroup = {
  label: "Approvals",
  rows: [
    ws("approvals.read", "See the approvals queue", READERS, {
      care_agent: "assigned complaints only",
    }),
    ws("approvals.decide.reply", "Decide a held reply", RV_MG),
    ws(
      "approvals.decide.complaint_reply",
      "Decide a complaint reply",
      RV_MG,
      complaintDecision,
    ),
    ws("approvals.decide.report", "Decide a held report", RV_MG),
    ws(
      "approvals.decide.recipient_list_change",
      "Decide another admin's list change",
      [],
      {
        workspace_admin: "never their own change",
      },
    ),
    ws("approvers.manage", "Choose who approves what", WA),
    ws("complaints.read", "See complaints", READERS, {
      care_agent: "assigned only",
    }),
    ws("complaints.reply", "Reply to a complaint", ["care_agent"]),
    ws("replies.read", "See sent replies", READERS, {
      care_agent: "assigned complaints only",
    }),
  ],
};

const reports: PermissionGroup = {
  label: "Reports and lists",
  rows: [
    readers("reports.read", "See reports and download them"),
    ws("reports.create", "Make a new report", [
      "engineer",
      "manager",
      "workspace_admin",
    ]),
    readers("recipient_lists.read", "See recipient lists"),
    ws("recipient_lists.manage", "Propose a list change", WA),
    readers("schedules.read", "See schedules and alert rules"),
    ws("schedules.manage", "Create, change and pause schedules", WA),
    readers("branding.read", "See the name and logo"),
    ws("branding.manage", "Change the name and logo", WA),
  ],
};

const agent: PermissionGroup = {
  label: "Email agent",
  rows: [
    readers("agent_runs.read", "See email agent runs"),
    ws("agent_runs.rerun", "Run the email agent again", WA_EN),
    readers("agent_settings.read", "See email agent settings"),
    ws("agent_settings.manage", "Change email agent settings", WA),
  ],
};

const administration: PermissionGroup = {
  label: "Administration",
  rows: [
    readers("members.read", "See who is in the workspace"),
    readers("settings.read", "See workspace settings"),
    ws("settings.manage", "Change workspace settings", WA),
    ws("audit.read", "Read the audit trail", WA),
  ],
};

export const mvpGroups: PermissionGroup[] = [
  organisation,
  data,
  analysis,
  approvals,
  reports,
  agent,
  administration,
];

export const v1Rows: Readonly<Record<string, PermissionRow[]>> = {
  "Data and loads": [
    ws("cells.read", "See cell pages", READERS, {
      field_engineer: "assigned cells only",
    }),
    ws("cells.locate", "Find cells near a place", [...READERS, "care_agent"]),
  ],
  "Analysis and notes": [
    readers("forecasts.read", "See forecasts"),
    ws("questions.ask", "Ask CellScribe a question", ["engineer", "manager"]),
    readers("knowledge.read", "See the knowledge base"),
    ws("knowledge.manage", "Add a document to the knowledge base", WA),
  ],
  Approvals: [
    ws("approvals.decide.external_reply", "Decide an external reply", [
      "manager",
    ]),
    ws("approvals.decide.compliance_pack", "Decide a compliance pack", [
      "manager",
    ]),
    ws("approvals.decide.ticket", "Decide a P1 ticket", ["reviewer"]),
    ws("issues.triage", "Assign, watch and dismiss issues", ["engineer"]),
    readers("changes.read", "See changes and verifications"),
    ws("changes.register", "Register a change", ["engineer"]),
    ws("verifications.run", "Accept or rerun a verdict", ["engineer"]),
  ],
  "Reports and lists": [
    readers("compliance_packs.read", "See compliance packs"),
    ws("compliance_packs.edit", "Edit a compliance pack", [
      "engineer",
      "manager",
    ]),
  ],
};

const mvp: RoleTable = {
  roles: rolesList,
  groups: mvpGroups,
  integration_keys: null,
};

const v1: RoleTable = {
  roles: rolesList,
  groups: mvpGroups.map((group) => ({
    ...group,
    rows: [...group.rows, ...(v1Rows[group.label] ?? [])],
  })),
  integration_keys: {
    label: "Integration keys",
    can: "Use only the scopes it was granted",
    cannot: "Sign in to the interface",
  },
};

export const rolesFixtures = { mvp, v1 };
// J4's fixtures (J4 §6): the eight roles and 07b §4's table by release, MVP rows alone, then V1's rows and the integration-key line.
