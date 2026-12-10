import type { ReadSource } from "@/lib/reads";
import type { LiveEventType } from "@/lib/realtime";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { GroupPage, RecipientListPage } from "../schemas/choices-schema";
import type {
  AlertRule,
  AlertRulePage,
  Schedule,
  SchedulePage,
  ScheduleSource,
} from "../schemas/schedules-schema";
import { alertRulesService, schedulesService } from "../services";

export type SchedulesStore = ResourceStore<SchedulePage>;
export type AlertRulesStore = ResourceStore<AlertRulePage>;

const LIST_EVENTS: readonly LiveEventType[] = ["report.sent", "reset"];
const CHOICE_EVENTS: readonly LiveEventType[] = ["reset"];
const isEmpty = (page: { data: unknown[] }) => page.data.length === 0;

export function schedulesSource(workspaceId: string): ReadSource<SchedulePage> {
  return {
    key: `reports.schedules:${workspaceId}`,
    events: LIST_EVENTS,
    create: () =>
      createResourceStore<SchedulePage>(
        async ({ signal }) => ({
          data: await schedulesService.list(workspaceId, { signal }),
        }),
        { isEmpty },
      ),
  };
}

export function alertRulesSource(
  workspaceId: string,
): ReadSource<AlertRulePage> {
  return {
    key: `reports.alert-rules:${workspaceId}`,
    events: LIST_EVENTS,
    create: () =>
      createResourceStore<AlertRulePage>(
        async ({ signal }) => ({
          data: await alertRulesService.list(workspaceId, { signal }),
        }),
        { isEmpty },
      ),
  };
}

function choice<T>(
  key: string,
  read: (signal?: AbortSignal) => Promise<T>,
  empty: (data: T) => boolean = () => false,
) {
  return {
    key,
    events: CHOICE_EVENTS,
    create: () =>
      createResourceStore<T>(
        async ({ signal }) => ({ data: await read(signal) }),
        { isEmpty: empty },
      ),
  } satisfies ReadSource<T>;
}

export const scheduleGroupsSource = (workspaceId: string) =>
  choice<GroupPage>(
    `reports.schedules.groups:${workspaceId}`,
    (signal) => schedulesService.listGroups(workspaceId, { signal }),
    isEmpty,
  );

export const scheduleListsSource = (workspaceId: string) =>
  choice<RecipientListPage>(
    `reports.schedules.lists:${workspaceId}`,
    (signal) => schedulesService.listLists(workspaceId, { signal }),
    isEmpty,
  );

export const scheduleSourcesSource = (workspaceId: string) =>
  choice<ScheduleSource[]>(
    `reports.schedules.sources:${workspaceId}`,
    (signal) => schedulesService.listSources(workspaceId, { signal }),
  );

type Item = Schedule | AlertRule;
type Page<T extends Item> = { data: T[]; total: number };

export function mergedPage<T extends Item, P extends Page<T>>(
  page: P | null,
  next: T,
): { data: P } | null {
  if (!page) return null;
  const found = page.data.some(({ id }) => id === next.id);
  const data = found
    ? page.data.map((each) => (each.id === next.id ? next : each))
    : [...page.data, next];
  return { data: { ...page, data, total: data.length } };
}
// J12's stores: schedules and rules, refreshed on report.sent and reset, the form's choice reads, and the merge after a write.
