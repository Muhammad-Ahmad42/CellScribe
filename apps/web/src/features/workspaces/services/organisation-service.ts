import type { WriteOptions } from "@/lib/store";

import type {
  Organisation,
  OrganisationUpdate,
} from "../schemas/organisation-schema";

export interface OrganisationService {
  getOrganisation(organisationId: string): Promise<Organisation>;
  updateOrganisation(
    organisationId: string,
    body: OrganisationUpdate,
    options: WriteOptions,
  ): Promise<Organisation>;
  subscribe?(listener: () => void): () => void;
}
// The organisation service (B1 §6, B2 §6, B3 §6): the details B1 to B3 read, and the change B2 saves with its If-Match.
