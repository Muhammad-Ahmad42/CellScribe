import type { WriteOptions } from "@/lib/store";

import type { GroupPage, RecipientListPage } from "../schemas/choices-schema";
import type {
  Schedule,
  ScheduleCreate,
  SchedulePage,
  ScheduleSource,
  ScheduleUpdate,
} from "../schemas/schedules-schema";

export type SchedulesReadOptions = { signal?: AbortSignal };

export interface SchedulesService {
  list(
    workspaceId: string,
    options?: SchedulesReadOptions,
  ): Promise<SchedulePage>;
  create(
    workspaceId: string,
    body: ScheduleCreate,
    options: WriteOptions,
  ): Promise<Schedule>;
  update(
    workspaceId: string,
    scheduleId: string,
    body: ScheduleUpdate,
    options: WriteOptions,
  ): Promise<Schedule>;
  setPaused(
    workspaceId: string,
    scheduleId: string,
    paused: boolean,
    options: WriteOptions,
  ): Promise<Schedule>;
  listSources(
    workspaceId: string,
    options?: SchedulesReadOptions,
  ): Promise<ScheduleSource[]>;
  listGroups(
    workspaceId: string,
    options?: SchedulesReadOptions,
  ): Promise<GroupPage>;
  listLists(
    workspaceId: string,
    options?: SchedulesReadOptions,
  ): Promise<RecipientListPage>;
}
// J12's schedules service (J12 §6.1): the list, create, edit, pause or resume with If-Match, and the form's sources, groups and lists.
