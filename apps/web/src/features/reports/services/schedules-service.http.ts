import {
  groupPageSchema,
  recipientListPageSchema,
} from "../schemas/choices-schema";
import {
  schedulePageSchema,
  scheduleSchema,
  sourceListSchema,
} from "../schemas/schedules-schema";
import {
  itemPath,
  readJson,
  workspacePath,
  writeJson,
} from "./schedules-calls.http";
import type { SchedulesService } from "./schedules-service";

const LIMIT = 50;
const KIND = "schedules";

export const schedulesService: SchedulesService = {
  list: (workspaceId, options) =>
    readJson(workspacePath(workspaceId, KIND), schedulePageSchema, {
      signal: options?.signal,
      params: { limit: LIMIT },
    }),
  create: (workspaceId, body, options) =>
    writeJson("post", workspacePath(workspaceId, KIND), body, scheduleSchema, {
      ...options,
      ifMatch: null,
    }),
  update: (workspaceId, scheduleId, body, options) =>
    writeJson(
      "patch",
      itemPath(workspaceId, KIND, scheduleId),
      body,
      scheduleSchema,
      options,
    ),
  setPaused: (workspaceId, scheduleId, paused, options) =>
    writeJson(
      "post",
      `${itemPath(workspaceId, KIND, scheduleId)}/${paused ? "pause" : "resume"}`,
      undefined,
      scheduleSchema,
      options,
    ),
  listSources: async (workspaceId, options) =>
    (
      await readJson(workspacePath(workspaceId, "sources"), sourceListSchema, {
        signal: options?.signal,
        params: { limit: LIMIT },
      })
    ).data.map(({ id, name }) => ({ id, name })),
  listGroups: (workspaceId, options) =>
    readJson(workspacePath(workspaceId, "groups"), groupPageSchema, {
      signal: options?.signal,
    }),
  listLists: (workspaceId, options) =>
    readJson(
      workspacePath(workspaceId, "recipient-lists"),
      recipientListPageSchema,
      {
        signal: options?.signal,
        params: { purpose: "reports" },
      },
    ),
};
// The live schedules service: GET, POST and PATCH …/schedules, its pause and resume, and GET …/sources, …/groups and the lists for reports.
