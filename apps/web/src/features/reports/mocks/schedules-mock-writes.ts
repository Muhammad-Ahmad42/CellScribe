import { now } from "@/lib/clock";

import type {
  Schedule,
  ScheduleCreate,
  ScheduleUpdate,
} from "../schemas/schedules-schema";
import { groupsFixtures } from "./groups.fixtures";
import { kpisFixtures } from "./kpis.fixtures";
import { recipientListsFixtures } from "./recipient-lists.fixtures";
import { MAILBOX_SOURCE, UPLOAD_SOURCE } from "./schedules.fixtures";
import { checkWrite, failSchedules } from "./schedules-access";
import {
  heldPage,
  newId,
  nowIso,
  pausedBy,
  scheduleKeys,
  storePage,
} from "./schedules-mock-state";
import { nextDueOf } from "./schedules-next-due";

const listOf = (id: string) => {
  const found = recipientListsFixtures.northRegion.data.find(
    (each) => each.id === id,
  );
  return found ? { id: found.id, name: found.name } : null;
};

function scopeOf(body: ScheduleUpdate, held: Schedule["scope"]) {
  const groups =
    body.group_ids === undefined
      ? held.groups
      : body.group_ids === null
        ? "all"
        : groupsFixtures.list.data
            .filter(({ id }) => body.group_ids?.includes(id))
            .map(({ id, name }) => ({ id, name }));
  const kpis =
    body.kpi_slots === undefined
      ? held.kpis
      : body.kpi_slots === null
        ? "all"
        : kpisFixtures.catalogue.data
            .filter(({ slot }) => body.kpi_slots?.includes(slot))
            .map(({ slot, name }) => ({ slot, name }));
  return { groups, kpis } as Schedule["scope"];
}

function applied(held: Schedule, body: ScheduleUpdate): Schedule {
  const list = body.recipient_list_id
    ? listOf(body.recipient_list_id)
    : held.recipient_list;
  if (!list) return failSchedules("unavailable");
  const sources = [MAILBOX_SOURCE, UPLOAD_SOURCE];
  const next: Schedule = {
    ...held,
    ...Object.fromEntries(
      Object.entries(body).filter(([key]) =>
        ["name", "cadence", "weekday", "month_day", "at_local"].includes(key),
      ),
    ),
    ...(body.formats ? { formats: body.formats } : {}),
    ...(body.pdf_theme ? { pdf_theme: body.pdf_theme } : {}),
    ...(body.wait_minutes === undefined
      ? {}
      : { wait_minutes: body.wait_minutes }),
    scope: scopeOf(body, held.scope),
    recipient_list: list,
    wait_sources: body.wait_source_ids
      ? sources.filter(({ id }) => body.wait_source_ids?.includes(id))
      : held.wait_sources,
  };
  if (next.paused_at === null) next.next_due_at = nextDueOf(next, now());
  return next;
}

function save(workspaceId: string, next: Schedule) {
  const page = heldPage(workspaceId, "schedules");
  const exists = page.data.some(({ id }) => id === next.id);
  const data = exists
    ? page.data.map((each) => (each.id === next.id ? next : each))
    : [...page.data, next];
  storePage(workspaceId, "schedules", { ...page, data, total: data.length });
  return structuredClone(next);
}

function heldSchedule(workspaceId: string, id: string, ifMatch: string | null) {
  const found = heldPage(workspaceId, "schedules").data.find(
    (each) => each.id === id,
  );
  if (!found) return failSchedules("notFound");
  if (ifMatch !== `"${found.version}"`) failSchedules("contentChanged");
  return found;
}

export function createMockSchedule(
  workspaceId: string,
  body: ScheduleCreate,
  key: string,
) {
  checkWrite(workspaceId);
  return scheduleKeys.run(key, body, () => {
    const blank = heldPage(workspaceId, "schedules").data[0];
    const base = {
      ...(blank ?? ({} as Schedule)),
      id: newId("019a9210"),
      paused_at: null,
      paused_by: null,
      last_report: null,
      version: 1,
      allowed_actions: ["edit", "pause"],
      withheld_actions: [],
    } as Schedule;
    return save(workspaceId, applied(base, body));
  }) as Schedule;
}

export function updateMockSchedule(
  workspaceId: string,
  id: string,
  body: ScheduleUpdate,
  ifMatch: string | null,
) {
  checkWrite(workspaceId);
  const held = heldSchedule(workspaceId, id, ifMatch);
  return save(workspaceId, {
    ...applied(held, body),
    version: held.version + 1,
  });
}

export function pauseMockSchedule(
  workspaceId: string,
  id: string,
  paused: boolean,
  ifMatch: string | null,
) {
  checkWrite(workspaceId);
  const held = heldSchedule(workspaceId, id, ifMatch);
  if (Boolean(held.paused_at) === paused) return structuredClone(held);
  const next: Schedule = {
    ...held,
    version: held.version + 1,
    paused_at: paused ? nowIso() : null,
    paused_by: paused ? pausedBy(workspaceId) : null,
    next_due_at: paused ? null : nextDueOf(held, now()),
    allowed_actions: ["edit", paused ? "resume" : "pause"],
  };
  return save(workspaceId, next);
}
// Mock only: J12's schedule writes on the held copy: create once per key, edit, pause and resume checked by If-Match, next send recut.
