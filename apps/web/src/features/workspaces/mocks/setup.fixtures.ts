import type { Setup, SetupStep } from "../schemas/setup-schema";
import {
  DAILY,
  done,
  FIRST_REPORT,
  MAILBOX,
  skipped,
  target,
  toDo,
  unknown,
  waiting,
  WEEKLY,
} from "./setup-fixture-parts";

const CONNECTED = done("connect_data", "2026-11-18T06:05:00Z");
const UPLOADED = done("first_file", "2026-11-18T06:40:00Z");
const CHECKED = done("data_health", "2026-11-18T06:52:00Z");
const SCHEDULED = done("schedule", "2026-11-18T07:10:00Z");
const LIBRARY_SKIPPED = skipped("action_library", "2026-11-18T06:45:00Z");

const isDone = ({ state }: SetupStep) => state === "done";

export function counted(
  steps: SetupStep[],
): Pick<Setup, "steps" | "progress" | "required_done"> {
  return {
    steps,
    progress: { done: steps.filter(isDone).length, total: steps.length },
    required_done: steps.filter(({ required }) => required).every(isDone),
  };
}

const NOT_RUNNING: Setup["running"] = {
  mailbox: MAILBOX,
  schedules: [],
  first_report_at: null,
};

const RUNNING: Setup["running"] = {
  mailbox: MAILBOX,
  schedules: [DAILY],
  first_report_at: FIRST_REPORT,
};

const setup = (
  steps: SetupStep[],
  running: Setup["running"],
  version = 2,
): Setup => ({
  ...counted(steps),
  running,
  partial: [],
  withheld_actions: [],
  version,
});

export const setupNew = setup(
  [
    toDo("connect_data"),
    toDo("first_file"),
    waiting("data_health"),
    toDo("schedule"),
    toDo("action_library"),
    toDo("invite_team"),
  ],
  { ...NOT_RUNNING, mailbox: { ...MAILBOX, last_received_at: null } },
  1,
);

export const setupHalfway = setup(
  [
    CONNECTED,
    UPLOADED,
    toDo("data_health"),
    toDo("schedule"),
    LIBRARY_SKIPPED,
    toDo("invite_team"),
  ],
  NOT_RUNNING,
);

export const setupMappingNeeded = setup(
  [
    CONNECTED,
    {
      ...toDo("first_file"),
      target: target("first_file", "settings.fileFormats"),
    },
    waiting("data_health"),
    toDo("schedule"),
    toDo("action_library"),
    toDo("invite_team"),
  ],
  NOT_RUNNING,
);

export const setupRequiredDone = setup(
  [
    CONNECTED,
    UPLOADED,
    CHECKED,
    SCHEDULED,
    LIBRARY_SKIPPED,
    toDo("invite_team"),
  ],
  RUNNING,
);

export const setupAllDone = setup(
  [
    CONNECTED,
    UPLOADED,
    CHECKED,
    SCHEDULED,
    done("action_library", "2026-11-18T07:25:00Z"),
    done("invite_team", "2026-11-18T07:31:00Z"),
  ],
  RUNNING,
);

export const setupPartial: Setup = {
  ...setup(
    [...setupHalfway.steps.slice(0, 5), unknown("invite_team")],
    NOT_RUNNING,
  ),
  partial: ["invite_team"],
};

export const setupMailboxUnread: Setup = {
  ...setup(setupHalfway.steps, { ...NOT_RUNNING, mailbox: null }),
  partial: ["mailbox"],
};

export const setupCompletePartial: Setup = {
  ...setup(setupRequiredDone.steps, {
    ...RUNNING,
    schedules: null,
    first_report_at: null,
  }),
  partial: ["schedules"],
};

export const setupCompleteNoMailbox: Setup = {
  ...setup(setupRequiredDone.steps, { ...RUNNING, mailbox: null }),
  partial: ["mailbox"],
};

export const setupMailboxDisconnected = setup(setupRequiredDone.steps, {
  ...RUNNING,
  mailbox: {
    ...MAILBOX,
    state: "disconnected",
    disconnected_at: "2026-11-18T04:15:00Z",
  },
});

export const setupNoEmailYet = setup(setupRequiredDone.steps, {
  ...RUNNING,
  mailbox: { ...MAILBOX, last_received_at: null },
});

export const setupTwoSchedules = setup(setupRequiredDone.steps, {
  ...RUNNING,
  schedules: [DAILY, WEEKLY],
});

export const setupNoSchedule = setup(setupRequiredDone.steps, NOT_RUNNING);

export const SETUP_FIXTURES: Readonly<Record<string, Setup>> = {
  setupNew,
  setupHalfway,
  setupMappingNeeded,
  setupRequiredDone,
  setupAllDone,
  setupPartial,
  setupMailboxUnread,
  setupCompletePartial,
  setupCompleteNoMailbox,
  setupMailboxDisconnected,
  setupNoEmailYet,
  setupTwoSchedules,
  setupNoSchedule,
};
// The setup fixtures of B5 §6 and B7 §6, each a whole setup with its steps, progress and what runs, by the name a variant gives.
