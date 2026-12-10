import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import { type LicenceRead, licenceReadSchema } from "../schemas/licence-schema";
import type { LicenceService } from "./licence-service";

const pathOf = (organisationId: string) =>
  `/v1/organisations/${pathSegment(organisationId)}/licence`;

function readOf(data: unknown, call: string): LicenceRead {
  const parsed = licenceReadSchema.safeParse(data);
  if (parsed.success) return parsed.data;
  throw appError("defect", {
    title: `The ${call} /licence answer broke the contract.`,
  });
}

export const licenceService: LicenceService = {
  async get(organisationId, context) {
    const response = await http.get<unknown>(pathOf(organisationId), {
      signal: context?.signal,
    });
    return readOf(response.data, "GET");
  },
  async install(organisationId, file, options) {
    const form = new FormData();
    form.append("file", file, file.name);
    const response = await http.post<unknown>(pathOf(organisationId), form, {
      headers: writeHeaders(options),
    });
    return readOf(response.data, "POST");
  },
};
// The live licence service: GET and the multipart POST of /licence through lib/http, parsed by Zod.
