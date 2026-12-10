import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  integrationListSchema,
  integrationSchema,
} from "../schemas/integrations-schema";
import type { IntegrationsService } from "./integrations-service";

const pathOf = (workspaceId: string, rest = "") =>
  `/v1/workspaces/${pathSegment(workspaceId)}/integrations${rest}`;

type Parser<T> = {
  safeParse(data: unknown): { success: true; data: T } | { success: false };
};

function parsed<T>(schema: Parser<T>, data: unknown, call: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw appError("defect", {
      title: `The ${call} /integrations answer broke the contract.`,
    });
  }
  return result.data;
}

export const integrationsService: IntegrationsService = {
  async list(workspaceId, { signal }) {
    const response = await http.get<unknown>(pathOf(workspaceId), { signal });
    return parsed(integrationListSchema, response.data, "GET");
  },
  async connect(workspaceId, body, options) {
    const response = await http.post<unknown>(pathOf(workspaceId), body, {
      headers: writeHeaders(options),
    });
    return parsed(integrationSchema, response.data, "POST");
  },
  async test(workspaceId, integrationId, options) {
    const path = pathOf(workspaceId, `/${pathSegment(integrationId)}/test`);
    const response = await http.post<unknown>(path, undefined, {
      headers: writeHeaders(options),
    });
    return parsed(integrationSchema, response.data, "POST test");
  },
};
// The live integrations service: GET and POST /integrations and POST /integrations/{id}/test, parsed by Zod.
