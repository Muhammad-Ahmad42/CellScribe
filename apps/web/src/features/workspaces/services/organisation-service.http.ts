import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import { organisationSchema } from "../schemas/organisation-schema";
import type { OrganisationService } from "./organisation-service";

const path = (organisationId: string) =>
  `/v1/organisations/${pathSegment(organisationId)}`;

function parse(data: unknown) {
  const parsed = organisationSchema.safeParse(data);
  if (parsed.success) return parsed.data;
  throw appError("defect", {
    title: "The organisation answer broke the contract.",
  });
}

export const organisationService: OrganisationService = {
  async getOrganisation(organisationId) {
    const response = await http.get<unknown>(path(organisationId));
    return parse(response.data);
  },
  async updateOrganisation(organisationId, body, options) {
    const response = await http.patch<unknown>(path(organisationId), body, {
      headers: writeHeaders(options),
    });
    return parse(response.data);
  },
};
// The live organisation service: GET and PATCH /v1/organisations/{id} through lib/http, the PATCH with If-Match, parsed with Zod.
