import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

import {
  fieldSessionSchema,
  sessionSamplePageSchema,
  sessionTrackSchema,
} from "../schemas/field-session-schema";
import type { FieldSessionsService } from "./field-sessions-service";

const FALLBACK = "cellscribe-session.xlsx";
const SHEET =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const PAGE_SIZE = 50;

const base = (workspaceId: string, sessionId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/sessions/${pathSegment(sessionId)}`;

function broken(what: string): never {
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

function fileName(disposition: unknown): string {
  if (typeof disposition !== "string") return FALLBACK;
  return /filename="?([^";]+)"?/i.exec(disposition)?.[1] ?? FALLBACK;
}

export const fieldSessionsService: FieldSessionsService = {
  async get(workspaceId, sessionId, options) {
    const response = await http.get<unknown>(base(workspaceId, sessionId), {
      signal: options?.signal,
    });
    const parsed = fieldSessionSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("session");
  },
  async track(workspaceId, sessionId, options) {
    const path = `${base(workspaceId, sessionId)}/track`;
    const response = await http.get<unknown>(path, { signal: options?.signal });
    const parsed = sessionTrackSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("route");
  },
  async samples(workspaceId, sessionId, cursor, options) {
    const path = `${base(workspaceId, sessionId)}/samples`;
    const response = await http.get<unknown>(path, {
      params: { limit: PAGE_SIZE, cursor: cursor ?? undefined },
      signal: options?.signal,
    });
    const parsed = sessionSamplePageSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("readings");
  },
  async export(workspaceId, sessionId, options) {
    const path = `${base(workspaceId, sessionId)}/export`;
    const response = await http.get<Blob>(path, {
      params: { format: "xlsx" },
      responseType: "blob",
      signal: options?.signal,
    });
    const disposition: unknown = response.headers["content-disposition"];
    const blob = new Blob([response.data], { type: SHEET });
    return { name: fileName(disposition), blob };
  },
};
// The live field sessions service: GET …/sessions/{id}, its /track, /samples and /export?format=xlsx, parsed with Zod.
