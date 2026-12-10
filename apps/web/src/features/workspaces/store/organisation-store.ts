import { createResourceStore, type ResourceStore } from "@/lib/store";

import {
  etagOf,
  type Organisation,
  type OrganisationUpdate,
} from "../schemas/organisation-schema";
import { organisationService } from "../services";

export type OrganisationStore = ResourceStore<Organisation>;

export const organisationStoreKey = (organisationId: string) =>
  `workspaces.organisation:${organisationId}`;

export function createOrganisationStore(
  organisationId: string,
): OrganisationStore {
  return createResourceStore<Organisation>(
    async () => {
      const data = await organisationService.getOrganisation(organisationId);
      return { data, version: etagOf(data.version) };
    },
    { isEmpty: () => false, invalidatedBy: organisationService.subscribe },
  );
}

export function saveOrganisation(
  store: OrganisationStore,
  organisationId: string,
  update: OrganisationUpdate,
) {
  return store.getState().write(
    "save",
    async (options) => {
      const data = await organisationService.updateOrganisation(
        organisationId,
        update,
        options,
      );
      return { data, version: etagOf(data.version) };
    },
    { body: update },
  );
}
// The organisation of B1 to B3 in its registry: read by ID, and B2's save keyed by its body with the version as If-Match.
