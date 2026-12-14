import type { components } from "@cellscribe/contracts";

import type {
  SeedAgentSetting,
  SeedMailbox,
  SeedRecipientList,
  SeedSender,
} from "./seed-agent-types";
import type {
  SeedRun,
  SeedRunLoad,
  SeedRuns,
  SeedRunStep,
} from "./seed-analysis-types";
import type {
  SeedColumnMap,
  SeedGroup,
  SeedHealth,
  SeedKpi,
  SeedLoad,
  SeedReads,
  SeedSource,
  SeedUpload,
} from "./seed-load-types";

type Me = components["schemas"]["Me"];

export interface SeedOrganisation {
  id: string;
  name: string;
  kind: "operator";
}

export interface SeedWorkspace {
  id: string;
  organisation_id: string;
  name: string;
  time_zone: string;
  data_region: string;
}

export interface SeedPerson {
  id: string;
  display_name: string;
  email: string;
  locale: string;
}

export interface SeedMembership {
  person: string;
  workspace: string;
  role: string;
  started_at: string;
  active: boolean;
}

export interface SeedOrgAdmin {
  organisation: string;
  person: string;
}

export interface SeedInvitation {
  id: string;
  organisation: string;
  workspace: string;
  role: string;
  email: string;
  invited_by: string;
  created_at: string;
  expires_at: string;
}

export interface SeedJob {
  id: number;
  workspace: string;
  kind: string;
  state: "waiting" | "running" | "failed";
  step: string | null;
  attempts: number;
  max_attempts: number;
  created_at: string;
  run_after: string;
  started_at: string | null;
  failed_at: string | null;
  trace: string | null;
  payload: Readonly<Record<string, string>>;
}

export interface SeedExpected {
  me: { managerV1: Me; orgAdmin: Me; managerMvp: Me; orgAdminMvp: Me };
  jobs: {
    workspace: string;
    viewer: string;
    list: unknown[];
    summary: unknown;
  };
  reads: SeedReads;
  runs: SeedRuns;
}

export interface SeedFile {
  clock: string;
  organisations: SeedOrganisation[];
  workspaces: SeedWorkspace[];
  people: SeedPerson[];
  memberships: SeedMembership[];
  org_admins: SeedOrgAdmin[];
  invitations: SeedInvitation[];
  jobs: SeedJob[];
  kpis: SeedKpi[];
  groups: SeedGroup[];
  sources: SeedSource[];
  column_maps: SeedColumnMap[];
  files: SeedUpload[];
  loads: SeedLoad[];
  source_health: SeedHealth[];
  runs: SeedRun[];
  run_steps: SeedRunStep[];
  run_loads: SeedRunLoad[];
  agent_settings: SeedAgentSetting[];
  sender_allowlist: SeedSender[];
  recipient_lists: SeedRecipientList[];
  mailboxes: SeedMailbox[];
  expected: SeedExpected;
}

// The shape of infra/seed/cellscribe-seed.json: the fixtures' records for the tables that exist, and the mock answers to match.
