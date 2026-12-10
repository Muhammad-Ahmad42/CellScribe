import { ORGANISATION } from "@/lib/session/mocks/mock-directory";

import type { Organisation } from "../schemas/organisation-schema";

export const organisationProvisioned: Organisation = {
  id: ORGANISATION.id,
  name: ORGANISATION.name,
  kind: null,
  country: null,
  version: 1,
  workspace_count: 0,
  mailbox_domain: "mail.cellscribe.example",
};

export const organisationDetailsSaved: Organisation = {
  ...organisationProvisioned,
  kind: "operator",
  country: "SA",
  version: 2,
};

export const organisationMsp: Organisation = {
  ...organisationDetailsSaved,
  kind: "msp",
};

export const organisationWithWorkspaces: Organisation = {
  ...organisationDetailsSaved,
  workspace_count: 2,
};

export const ORGANISATION_FIXTURES: Readonly<Record<string, Organisation>> = {
  organisationDetailsSaved,
  organisationMsp,
  organisationWithWorkspaces,
};
// The organisation fixtures of B1 to B3 (B1 §6, B2 §6, B3 §6): as provisioned, details saved, an MSP, and one with two workspaces.
