import { problemFixtures } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";
import {
  addMockWorkspace,
  mockCreated,
} from "@/lib/session/mocks/mock-created";

import type {
  WorkspaceCreate,
  WorkspaceCreated,
} from "../schemas/organisation-schema";
import {
  mockOrganisation,
  requireMockCapability,
} from "./organisation-mock-state";
import { mailboxAddressTaken, workspaceInvalid } from "./workspace.fixtures";

const SOURCE = "workspaces";
const answers = createMockIdempotency<WorkspaceCreated>();

const REFUSALS = {
  createError: problemFixtures.unavailable,
  createRateLimited: problemFixtures.rateLimited,
  mailboxTaken: mailboxAddressTaken,
  workspaceInvalid,
} as const;

export function createMockWorkspace(
  organisationId: string,
  body: WorkspaceCreate,
  idempotencyKey: string,
): WorkspaceCreated {
  requireMockCapability(organisationId, "workspaces.manage");
  const variant = variantFor(SOURCE) ?? "";
  const refusal = REFUSALS[variant as keyof typeof REFUSALS];
  if (refusal) throw structuredClone(refusal);
  const { mailbox_domain: domain } = mockOrganisation(organisationId);
  const made = answers.run(idempotencyKey, { organisationId, body }, () => {
    const address = `${body.mailbox_local_part}@${domain}`;
    if (mockCreated().some(({ mailbox }) => mailbox === address)) {
      throw structuredClone(mailboxAddressTaken);
    }
    const { id } = addMockWorkspace(
      { name: body.name, time_zone: body.time_zone },
      address,
    );
    return { workspace: { id }, mailbox: { address } };
  });
  if (variant === "createTimeout")
    throw structuredClone(problemFixtures.timeout);
  return made;
}

export function resetMockWorkspaces(): void {
  answers.reset();
}
// Mock only: a workspace created under its Idempotency-Key (a replay gets the first answer), or refused as the toolbar's variant says.
