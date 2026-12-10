import type { Capability } from "@/config/capabilities";
import { appError } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";
import { mockCreatedWorkspaces } from "@/lib/session/mocks/mock-created";
import { ORGANISATION } from "@/lib/session/mocks/mock-directory";
import { mockOrganisationCan } from "@/lib/session/mocks/mock-member";

import {
  etagOf,
  type Organisation,
  type OrganisationUpdate,
} from "../schemas/organisation-schema";
import {
  ORGANISATION_FIXTURES,
  organisationProvisioned,
} from "./organisation.fixtures";
import { organisationChanged, organisationInvalid } from "./workspace.fixtures";

const SOURCE = "workspaces";
const held = new Map<string, Organisation>();
const changedOnce = new Set<string>();

const FAILURES = {
  saveError: problemFixtures.unavailable,
  saveTimeout: problemFixtures.timeout,
  saveRateLimited: problemFixtures.rateLimited,
} as const;

const variantOf = () => variantFor(SOURCE) ?? "organisationProvisioned";

function stored(organisationId: string): Organisation {
  if (organisationId !== ORGANISATION.id) {
    throw appError("not_found", { status: 404, title: "Not found" });
  }
  const base = ORGANISATION_FIXTURES[variantOf()] ?? organisationProvisioned;
  return held.get(`${organisationId}|${variantOf()}`) ?? base;
}

export function requireMockCapability(
  organisationId: string,
  capability: Capability,
): void {
  const can = mockOrganisationCan(organisationId, capability);
  if (can === null) {
    throw appError("not_found", { status: 404, title: "Not found" });
  }
  if (!can) throw structuredClone(problemFixtures.forbidden);
}

export function mockOrganisation(organisationId: string): Organisation {
  const current = stored(organisationId);
  const created = mockCreatedWorkspaces().length;
  return { ...current, workspace_count: current.workspace_count + created };
}

function forcedFailure(variant: string) {
  const failure = FAILURES[variant as keyof typeof FAILURES];
  if (failure) throw structuredClone(failure);
  if (variant === "organisationInvalid") {
    throw structuredClone(organisationInvalid);
  }
}

export function saveMockOrganisation(
  organisationId: string,
  body: OrganisationUpdate,
  ifMatch: string | null,
): Organisation {
  requireMockCapability(organisationId, "organisations.manage");
  forcedFailure(variantOf());
  const current = stored(organisationId);
  const key = `${organisationId}|${variantOf()}`;
  if (ifMatch !== etagOf(current.version)) {
    throw structuredClone(organisationChanged);
  }
  if (variantOf() === "organisationChanged" && !changedOnce.has(key)) {
    changedOnce.add(key);
    held.set(key, { ...current, version: current.version + 1 });
    throw structuredClone(organisationChanged);
  }
  held.set(key, { ...current, ...body, version: current.version + 1 });
  return mockOrganisation(organisationId);
}

export function resetMockOrganisation(): void {
  held.clear();
  changedOnce.clear();
}
// Mock only: the organisation as the API holds it per variant, saved with If-Match (412 when stale), and the failures the toolbar forces.
