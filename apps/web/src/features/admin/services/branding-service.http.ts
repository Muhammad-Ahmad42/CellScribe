import { appError } from "@/lib/errors";
import { http, pathSegment, versionOf, writeHeaders } from "@/lib/http";

import { brandingSchema } from "../schemas/branding-schema";
import type { BrandingRead, BrandingService } from "./branding-service";

const pathOf = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/branding`;

type Answer = Parameters<typeof versionOf>[0] & { data: unknown };

function readOf(response: Answer, call: string): BrandingRead {
  const parsed = brandingSchema.safeParse(response.data);
  if (!parsed.success) {
    throw appError("defect", {
      title: `The ${call} /branding answer broke the contract.`,
    });
  }
  return { branding: parsed.data, version: versionOf(response) };
}

export const brandingService: BrandingService = {
  async get(workspaceId, options) {
    const response = await http.get<unknown>(pathOf(workspaceId), {
      signal: options?.signal,
    });
    return readOf(response, "GET");
  },
  async saveName(workspaceId, body, options) {
    const response = await http.patch<unknown>(pathOf(workspaceId), body, {
      headers: writeHeaders(options),
    });
    return readOf(response, "PATCH");
  },
  async uploadLogo(workspaceId, logo, options) {
    const form = new FormData();
    form.append("logo", logo.file, logo.file.name);
    const response = await http.post<unknown>(
      `${pathOf(workspaceId)}/logo`,
      form,
      { headers: writeHeaders(options) },
    );
    return readOf(response, "POST");
  },
  async removeLogo(workspaceId, options) {
    const response = await http.delete<unknown>(`${pathOf(workspaceId)}/logo`, {
      headers: writeHeaders(options),
    });
    return readOf(response, "DELETE");
  },
};
// The live branding service: GET and PATCH /branding, POST and DELETE /branding/logo through lib/http with If-Match, parsed by Zod.
