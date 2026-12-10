import { NORTH, ORGANISATION_ADMIN } from "@/lib/session/mocks/mock-directory";

import type {
  SetupMailbox,
  SetupSchedule,
  SetupStep,
  SetupStepKey,
} from "../schemas/setup-schema";

const LOAD_ID = "019a8c39-5f76-7087-9198-d2a3b4c5d6e7";
const OPTIONAL: readonly SetupStepKey[] = [
  "action_library",
  "invite_team",
  "sites_and_cells",
];

const PAGES: Readonly<Record<SetupStepKey, string>> = {
  connect_data: "settings.dataSources",
  first_file: "analyses.uploads",
  data_health: "analyses.dataHealth",
  schedule: "settings.schedules",
  action_library: "settings.actionLibrary",
  invite_team: "setup.invitations",
  sites_and_cells: "settings.sites",
};

export function target(key: SetupStepKey, page = PAGES[key]) {
  const params: Record<string, string> = { workspaceId: NORTH.id };
  if (key === "data_health") params.loadId = LOAD_ID;
  return { nav_id: page, params };
}

export function toDo(key: SetupStepKey): SetupStep {
  const required = !OPTIONAL.includes(key);
  return {
    key,
    required,
    state: "to_do",
    done_at: null,
    skipped_by: null,
    skipped_at: null,
    target: target(key),
    allowed_actions: required ? [] : ["skip"],
    withheld_actions: [],
  };
}

export const done = (key: SetupStepKey, at: string): SetupStep => ({
  ...toDo(key),
  state: "done",
  done_at: at,
  allowed_actions: [],
});

export const skipped = (key: SetupStepKey, at: string): SetupStep => ({
  ...toDo(key),
  state: "skipped",
  skipped_by: ORGANISATION_ADMIN.display_name,
  skipped_at: at,
  allowed_actions: ["unskip"],
});

export const waiting = (key: SetupStepKey): SetupStep => ({
  ...toDo(key),
  state: "waiting",
  target: null,
});

export const unknown = (key: SetupStepKey): SetupStep => ({
  ...toDo(key),
  state: "unknown",
  allowed_actions: [],
});

export const MAILBOX: SetupMailbox = {
  address: "kpi-reports@mail.cellscribe.example",
  state: "connected",
  last_received_at: "2026-11-18T05:38:00Z",
  disconnected_at: null,
};

export const DAILY: SetupSchedule = {
  name: "Daily KPI report",
  cadence: "daily",
  at_local: "07:00",
  weekday: null,
  month_day: null,
  recipient_list_name: "Optimisation team",
  formats: ["xlsx", "pdf"],
};

export const WEEKLY: SetupSchedule = {
  name: "Weekly summary",
  cadence: "weekly",
  at_local: "08:30",
  weekday: 1,
  month_day: null,
  recipient_list_name: "Management",
  formats: ["pdf"],
};

export const FIRST_REPORT = "2026-11-19T04:00:00Z";
// The parts the setup fixtures are built from (B5 §6, B7 §6): a step in each state with its page, the mailbox and the schedules.
