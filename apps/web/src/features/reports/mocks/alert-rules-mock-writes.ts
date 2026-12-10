import type {
  AlertRule,
  AlertRuleCreate,
  AlertRuleUpdate,
} from "../schemas/schedules-schema";
import { groupsFixtures } from "./groups.fixtures";
import { kpisFixtures } from "./kpis.fixtures";
import { recipientListsFixtures } from "./recipient-lists.fixtures";
import { checkWrite, failSchedules } from "./schedules-access";
import {
  heldPage,
  newId,
  nowIso,
  pausedBy,
  scheduleKeys,
  storePage,
} from "./schedules-mock-state";

function applied(held: AlertRule, body: AlertRuleUpdate): AlertRule {
  const group = groupsFixtures.list.data.find(
    ({ id }) => id === (body.group_id ?? held.group.id),
  );
  const kpi = kpisFixtures.catalogue.data.find(
    ({ slot }) => slot === (body.slot ?? held.kpi.slot),
  );
  const list = recipientListsFixtures.northRegion.data.find(
    ({ id }) => id === (body.recipient_list_id ?? held.recipient_list.id),
  );
  if (!group || !kpi || !list) return failSchedules("unavailable");
  return {
    ...held,
    group: { id: group.id, name: group.name },
    kpi: { slot: kpi.slot, name: kpi.name, unit: kpi.unit },
    operator: body.operator ?? held.operator,
    threshold: body.threshold ?? held.threshold,
    recipient_list: { id: list.id, name: list.name },
  };
}

function save(workspaceId: string, next: AlertRule) {
  const page = heldPage(workspaceId, "rules");
  const clash = page.data.some(
    (each) =>
      each.id !== next.id &&
      each.group.id === next.group.id &&
      each.kpi.slot === next.kpi.slot &&
      each.operator === next.operator,
  );
  if (clash) failSchedules("alertRuleExists");
  const exists = page.data.some(({ id }) => id === next.id);
  const data = exists
    ? page.data.map((each) => (each.id === next.id ? next : each))
    : [...page.data, next];
  storePage(workspaceId, "rules", { ...page, data, total: data.length });
  return structuredClone(next);
}

function heldRule(workspaceId: string, id: string, ifMatch: string | null) {
  const found = heldPage(workspaceId, "rules").data.find(
    (each) => each.id === id,
  );
  if (!found) return failSchedules("notFound");
  if (ifMatch !== `"${found.version}"`) failSchedules("contentChanged");
  return found;
}

const blank: Omit<AlertRule, "group" | "kpi" | "recipient_list"> = {
  id: "",
  operator: "below",
  threshold: 0,
  last_fired_at: null,
  paused_at: null,
  paused_by: null,
  version: 1,
  allowed_actions: ["edit", "pause"],
  withheld_actions: [],
};

export function createMockRule(
  workspaceId: string,
  body: AlertRuleCreate,
  key: string,
) {
  checkWrite(workspaceId);
  return scheduleKeys.run(key, body, () => {
    const empty = { id: "", name: "" };
    const base = {
      ...blank,
      id: newId("019a9220"),
      group: empty,
      kpi: { ...empty, slot: 0, unit: "" },
      recipient_list: empty,
    };
    return save(workspaceId, applied(base, body));
  }) as AlertRule;
}

export function updateMockRule(
  workspaceId: string,
  id: string,
  body: AlertRuleUpdate,
  ifMatch: string | null,
) {
  checkWrite(workspaceId);
  const held = heldRule(workspaceId, id, ifMatch);
  return save(workspaceId, {
    ...applied(held, body),
    version: held.version + 1,
  });
}

export function pauseMockRule(
  workspaceId: string,
  id: string,
  paused: boolean,
  ifMatch: string | null,
) {
  checkWrite(workspaceId);
  const held = heldRule(workspaceId, id, ifMatch);
  if (Boolean(held.paused_at) === paused) return structuredClone(held);
  return save(workspaceId, {
    ...held,
    version: held.version + 1,
    paused_at: paused ? nowIso() : null,
    paused_by: paused ? pausedBy(workspaceId) : null,
    allowed_actions: ["edit", paused ? "resume" : "pause"],
  });
}
// Mock only: J12's alert rule writes: one rule per group, KPI and condition (409), If-Match on edit, pause and resume.
