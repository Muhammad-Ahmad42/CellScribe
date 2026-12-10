import { appError } from "@/lib/errors";
import { http, pathSegment, versionOf, writeHeaders } from "@/lib/http";

import {
  kpiSettingPageSchema,
  kpiSettingSchema,
  workspaceSettingsSchema,
} from "../schemas/workspace-settings-schema";
import type { WorkspaceSettingsService } from "./workspace-settings-service";

const PAGE_SIZE = 100;

const base = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}`;

function parsed<T>(
  schema: {
    safeParse(data: unknown): { success: true; data: T } | { success: false };
  },
  data: unknown,
  what: string,
): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const workspaceSettingsService: WorkspaceSettingsService = {
  async getSettings(workspaceId, options) {
    const response = await http.get<unknown>(`${base(workspaceId)}/settings`, {
      signal: options?.signal,
    });
    const settings = parsed(workspaceSettingsSchema, response.data, "settings");
    return { settings, version: versionOf(response) };
  },
  async updateSettings(workspaceId, body, options) {
    const response = await http.patch<unknown>(
      `${base(workspaceId)}/settings`,
      body,
      { headers: writeHeaders(options) },
    );
    const settings = parsed(workspaceSettingsSchema, response.data, "settings");
    return { settings, version: versionOf(response) };
  },
  async listKpis(workspaceId, options) {
    const response = await http.get<unknown>(
      `${base(workspaceId)}/kpis/settings`,
      { params: { limit: PAGE_SIZE }, signal: options?.signal },
    );
    return parsed(kpiSettingPageSchema, response.data, "KPI settings");
  },
  async updateKpi(workspaceId, slot, body, options) {
    const response = await http.patch<unknown>(
      `${base(workspaceId)}/kpis/${pathSegment(String(slot))}`,
      body,
      { headers: writeHeaders(options) },
    );
    return parsed(kpiSettingSchema, response.data, "KPI setting");
  },
};
// The live workspace settings service: GET and PATCH /settings with their ETag, GET /kpis/settings and PATCH /kpis/{slot}, parsed with Zod.
