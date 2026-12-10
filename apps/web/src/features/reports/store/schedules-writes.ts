import type {
  AlertRule,
  AlertRuleCreate,
  AlertRuleUpdate,
  Schedule,
  ScheduleCreate,
  ScheduleUpdate,
} from "../schemas/schedules-schema";
import { alertRulesService, schedulesService } from "../services";
import {
  type AlertRulesStore,
  mergedPage,
  type SchedulesStore,
} from "./schedules-store";

const versionOf = (item: { version: number } | null) =>
  item ? `"${item.version}"` : null;

export function saveSchedule(
  store: SchedulesStore,
  workspaceId: string,
  held: Schedule | null,
  body: ScheduleCreate | ScheduleUpdate,
) {
  const page = () => store.getState().resource.data;
  return store.getState().write(
    held ? `edit ${held.id}` : "create",
    async (options) => {
      const next = held
        ? await schedulesService.update(workspaceId, held.id, body, options)
        : await schedulesService.create(
            workspaceId,
            body as ScheduleCreate,
            options,
          );
      return mergedPage(page(), next);
    },
    { version: versionOf(held), body },
  );
}

export function pauseSchedule(
  store: SchedulesStore,
  workspaceId: string,
  held: Schedule,
  paused: boolean,
) {
  return store.getState().write(
    `${paused ? "pause" : "resume"} ${held.id}`,
    async (options) => {
      const next = await schedulesService.setPaused(
        workspaceId,
        held.id,
        paused,
        options,
      );
      return mergedPage(store.getState().resource.data, next);
    },
    { version: versionOf(held), body: { paused } },
  );
}

export function saveRule(
  store: AlertRulesStore,
  workspaceId: string,
  held: AlertRule | null,
  body: AlertRuleCreate | AlertRuleUpdate,
) {
  return store.getState().write(
    held ? `edit ${held.id}` : "create",
    async (options) => {
      const next = held
        ? await alertRulesService.update(workspaceId, held.id, body, options)
        : await alertRulesService.create(
            workspaceId,
            body as AlertRuleCreate,
            options,
          );
      return mergedPage(store.getState().resource.data, next);
    },
    { version: versionOf(held), body },
  );
}

export function pauseRule(
  store: AlertRulesStore,
  workspaceId: string,
  held: AlertRule,
  paused: boolean,
) {
  return store.getState().write(
    `${paused ? "pause" : "resume"} ${held.id}`,
    async (options) => {
      const next = await alertRulesService.setPaused(
        workspaceId,
        held.id,
        paused,
        options,
      );
      return mergedPage(store.getState().resource.data, next);
    },
    { version: versionOf(held), body: { paused } },
  );
}
// J12's writes through its stores: create or edit, pause or resume, each keyed once per body, with the item's version as If-Match.
