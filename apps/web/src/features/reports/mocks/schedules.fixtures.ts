import type { Schedule, SchedulePage } from "../schemas/schedules-schema";
import { NORTH_CLUSTER_ID } from "./groups.fixtures";
import {
  RAN_OPTIMISATION_ID,
  recipientListsFixtures,
} from "./recipient-lists.fixtures";
import { REPORT_ID } from "./reports.fixtures";

export const ALI = {
  id: "019a6e8b-52e3-7b7d-9f26-ad4e3c8e5b71",
  name: "Ali Example",
};
export const MAILBOX_SOURCE = {
  id: "019a6f31-3c4d-7e5f-8a6b-7c8d9e0f1a23",
  name: "Watched mailbox",
};
export const UPLOAD_SOURCE = {
  id: "019a6f32-4d5e-7f60-9b7c-8d9e0f1a2b34",
  name: "Uploads",
};

const optimisation = recipientListsFixtures.northRegion.data[0] ?? {
  id: "019a6f50-1a2b-7c3d-8e4f-5a6b7c8d9e01",
  name: "Optimisation team",
};
const toOptimisation = { id: optimisation.id, name: optimisation.name };

const daily: Schedule = {
  id: "019a7a10-1b2c-7d3e-8f4a-5b6c7d8e9f01",
  name: "Daily KPI report",
  cadence: "daily",
  at_local: "07:00",
  weekday: null,
  month_day: null,
  scope: { groups: "all", kpis: "all" },
  recipient_list: toOptimisation,
  formats: ["xlsx", "pdf"],
  pdf_theme: "light",
  wait_sources: [MAILBOX_SOURCE],
  wait_minutes: 90,
  next_due_at: "2026-11-19T04:00:00Z",
  paused_at: null,
  paused_by: null,
  last_report: { id: REPORT_ID, sent_at: "2026-11-18T04:00:00Z" },
  version: 3,
  allowed_actions: ["edit", "pause"],
  withheld_actions: [],
};

const weekly: Schedule = {
  ...daily,
  id: "019a7a10-2c3d-7e4f-9a5b-6c7d8e9f0a12",
  name: "Weekly KPI report",
  cadence: "weekly",
  weekday: 1,
  formats: ["xlsx"],
  next_due_at: "2026-11-23T04:00:00Z",
  last_report: {
    id: "019a8c5b-2c43-7d54-9e65-af7b8c9d0e01",
    sent_at: "2026-11-16T04:00:00Z",
  },
  version: 2,
};

const monthly: Schedule = {
  ...daily,
  id: "019a7a10-3d4e-7f50-ab6c-7d8e9f0a1b23",
  name: "Monthly KPI report",
  cadence: "monthly",
  month_day: 1,
  formats: ["pdf"],
  next_due_at: "2026-12-01T04:00:00Z",
  last_report: {
    id: "019a8c5b-3d54-7e65-af76-b08c9d0e1f12",
    sent_at: "2026-11-01T04:00:00Z",
  },
  version: 1,
};

const northWeekly: Schedule = {
  ...daily,
  id: "019a7a10-4e5f-7061-bc7d-8e9f0a1b2c34",
  name: "North cluster weekly",
  cadence: "weekly",
  weekday: 7,
  at_local: "08:00",
  scope: {
    groups: [{ id: NORTH_CLUSTER_ID, name: "North cluster" }],
    kpis: "all",
  },
  recipient_list: { id: RAN_OPTIMISATION_ID, name: "RAN optimisation" },
  formats: ["xlsx"],
  next_due_at: null,
  paused_at: "2026-11-10T06:30:00Z",
  paused_by: ALI,
  last_report: {
    id: "019a8c5b-4e65-7f76-b087-c19d0e1f2a23",
    sent_at: "2026-11-08T05:00:00Z",
  },
  allowed_actions: ["edit", "resume"],
  version: 4,
};

const page = (data: Schedule[]): SchedulePage => ({
  data,
  next_cursor: null,
  total: data.length,
  withheld_actions: [],
});

const pausedOf = (schedule: Schedule): Schedule => ({
  ...schedule,
  next_due_at: null,
  paused_at: "2026-11-10T06:30:00Z",
  paused_by: ALI,
  allowed_actions: ["edit", "resume"],
});

export const schedulesFixtures = {
  northRegion: page([daily, weekly, monthly, northWeekly]),
  empty: page([]),
  allPaused: page([daily, weekly, monthly].map(pausedOf).concat(northWeekly)),
};
// J12's schedules (J12 §6), all fake, against the reference morning: daily, weekly and monthly at 07:00, North cluster's paused one.
