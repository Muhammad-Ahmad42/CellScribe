import {
  alertRulePageSchema,
  alertRuleSchema,
} from "../schemas/schedules-schema";
import type { AlertRulesService } from "./alert-rules-service";
import {
  itemPath,
  readJson,
  workspacePath,
  writeJson,
} from "./schedules-calls.http";

const KIND = "alert-rules";

export const alertRulesService: AlertRulesService = {
  list: (workspaceId, options) =>
    readJson(workspacePath(workspaceId, KIND), alertRulePageSchema, {
      signal: options?.signal,
      params: { limit: 50 },
    }),
  create: (workspaceId, body, options) =>
    writeJson("post", workspacePath(workspaceId, KIND), body, alertRuleSchema, {
      ...options,
      ifMatch: null,
    }),
  update: (workspaceId, ruleId, body, options) =>
    writeJson(
      "patch",
      itemPath(workspaceId, KIND, ruleId),
      body,
      alertRuleSchema,
      options,
    ),
  setPaused: (workspaceId, ruleId, paused, options) =>
    writeJson(
      "post",
      `${itemPath(workspaceId, KIND, ruleId)}/${paused ? "pause" : "resume"}`,
      undefined,
      alertRuleSchema,
      options,
    ),
};
// The live alert rules service: GET, POST and PATCH …/alert-rules, and its pause and resume, each write with its key and If-Match.
