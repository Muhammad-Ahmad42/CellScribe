import { appError } from "@/lib/errors";
import { http, pathSegment, versionOf, writeHeaders } from "@/lib/http";

import { ssoSettingsSchema, ssoTestSchema } from "../schemas/sso-schema";
import type { SsoRead, SsoService } from "./sso-service";

const pathOf = (organisationId: string) =>
  `/v1/organisations/${pathSegment(organisationId)}/sso`;

type Answer = Parameters<typeof versionOf>[0] & { data: unknown };

function readOf(response: Answer, call: string): SsoRead {
  const parsed = ssoSettingsSchema.safeParse(response.data);
  if (!parsed.success) {
    throw appError("defect", {
      title: `The ${call} /sso answer broke the contract.`,
    });
  }
  return { settings: parsed.data, version: versionOf(response) };
}

export const ssoService: SsoService = {
  async get(organisationId, options) {
    const response = await http.get<unknown>(pathOf(organisationId), {
      signal: options?.signal,
    });
    return readOf(response, "GET");
  },
  async save(organisationId, body, options) {
    const response = await http.put<unknown>(pathOf(organisationId), body, {
      headers: writeHeaders(options),
    });
    return readOf(response, "PUT");
  },
  async test(organisationId, body, options) {
    const response = await http.post<unknown>(
      `${pathOf(organisationId)}/test`,
      body,
      { headers: writeHeaders(options) },
    );
    const parsed = ssoTestSchema.safeParse(response.data);
    if (!parsed.success) {
      throw appError("defect", {
        title: "The POST /sso/test answer broke the contract.",
      });
    }
    return parsed.data;
  },
};
// The live single sign-on service: GET and PUT /sso with If-Match and POST /sso/test through lib/http, answers parsed by Zod.
