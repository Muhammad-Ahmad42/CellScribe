import { onMockControlsChanged, runMock } from "@/lib/mock";

import { organisationProvisioned } from "../mocks/organisation.fixtures";
import {
  mockOrganisation,
  saveMockOrganisation,
} from "../mocks/organisation-mock-state";
import type { OrganisationService } from "./organisation-service";

export { resetMockOrganisation } from "../mocks/organisation-mock-state";

const SOURCE = "workspaces";

export const organisationService: OrganisationService = {
  getOrganisation: (organisationId) =>
    runMock(SOURCE, () => mockOrganisation(organisationId), {
      empty: organisationProvisioned,
    }),
  updateOrganisation: (organisationId, body, { ifMatch }) =>
    runMock(SOURCE, () => saveMockOrganisation(organisationId, body, ifMatch)),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock organisation service: the provisioned organisation or the variant's, saved with If-Match, under the workspaces scenario.
