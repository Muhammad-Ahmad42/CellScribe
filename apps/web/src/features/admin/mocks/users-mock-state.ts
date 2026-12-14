import { now } from "@/lib/clock";
import { type AppError, appError } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";

import type {
  OrganisationInvitation,
  OrganisationUser,
} from "../schemas/users-schema";
import { mockSentInvitations } from "./invitations-mock-state";
import {
  organisationInvitationOf,
  usersInvitationsFixtures,
} from "./users-invitations.fixtures";
import { usersProblemFixtures } from "./users-problems.fixtures";
import { LAYLA_REF, usersFixtures } from "./users.fixtures";

const SOURCE = "admin";
const DAY_MS = 24 * 60 * 60 * 1000;

const changed = {
  people: new Map<string, OrganisationUser>(),
  invitations: new Map<string, OrganisationInvitation>(),
};
const answers = {
  people: createMockIdempotency<OrganisationUser>(),
  invitations: createMockIdempotency<OrganisationInvitation>(),
};

type List = "people" | "invitations";

const READ_FAILURES: Readonly<Record<string, Partial<Record<List, AppError>>>> =
  {
    usersPeopleFails: { people: problemFixtures.unavailable },
    usersInvitationsFail: { invitations: problemFixtures.unavailable },
    usersReadRateLimited: {
      people: problemFixtures.rateLimited,
      invitations: problemFixtures.rateLimited,
    },
  };

const WRITE_FAILURES: Readonly<Record<string, AppError>> = {
  usersWriteTimeout: problemFixtures.timeout,
  usersWriteRateLimited: problemFixtures.rateLimited,
  usersWriteForbidden: problemFixtures.forbidden,
};

const variant = () => variantFor(SOURCE) ?? "";
const fail = (error: AppError): never => {
  throw structuredClone(error);
};

export function readFailure(list: List, cursor: string | null) {
  const failure = READ_FAILURES[variant()]?.[list];
  if (failure) fail(failure);
  if (cursor && variant() === "usersMoreFails") fail(problemFixtures.timeout);
}

export function writeFailure(conflict: AppError) {
  if (variant() === "usersWriteFresh") fail(usersProblemFixtures.mfaRequired);
  if (variant() === "usersWriteConflict") fail(conflict);
  const failure = WRITE_FAILURES[variant()];
  if (failure) fail(failure);
}

function basePeople(): OrganisationUser[] {
  if (variant() === "usersAllStates") return usersFixtures.allStates.data;
  if (variant() === "usersLong") return usersFixtures.long.data;
  return usersFixtures.sampleTelecom.data;
}

function baseInvitations(): OrganisationInvitation[] {
  const sent = mockSentInvitations().map(organisationInvitationOf);
  const fixtures = usersInvitationsFixtures;
  if (variant() === "usersAllStates")
    return [...sent, ...fixtures.allStates.data];
  if (variant() === "usersLong") return [...sent, ...fixtures.long.data];
  return [...sent, ...fixtures.organisation.data];
}

export const mockPeople = () =>
  basePeople().map((each) => changed.people.get(each.id) ?? each);

export const mockOrganisationInvitations = () =>
  baseInvitations().map((each) => changed.invitations.get(each.id) ?? each);

const stamp = () => new Date(now()).toISOString();
const missing = () => appError("not_found", { status: 404 });

function withdrawWaiting(email: string) {
  for (const each of mockOrganisationInvitations()) {
    if (each.email !== email || each.state !== "waiting") continue;
    changed.invitations.set(each.id, {
      ...each,
      state: "withdrawn",
      revoked_at: stamp(),
      allowed_actions: [],
    });
  }
}

function changePerson(
  id: string,
  key: string,
  turnOff: boolean,
): OrganisationUser {
  return answers.people.run(key, { id, turnOff }, () => {
    const person = mockPeople().find((each) => each.id === id);
    if (!person) throw missing();
    const action = turnOff ? "deactivate" : "reactivate";
    if (turnOff && person.state === "deactivated") {
      fail(usersProblemFixtures.alreadyDeactivated);
    }
    if (!turnOff && person.state === "active") {
      fail(usersProblemFixtures.alreadyActive);
    }
    if (!person.allowed_actions.includes(action))
      fail(problemFixtures.forbidden);
    const next: OrganisationUser = {
      ...person,
      state: turnOff ? "deactivated" : "active",
      deactivated_at: turnOff ? stamp() : null,
      deactivated_by: turnOff ? LAYLA_REF : null,
      memberships: [],
      devices: [],
      approver_duties: [],
      allowed_actions: [turnOff ? "reactivate" : "deactivate"],
    };
    changed.people.set(id, next);
    if (turnOff) withdrawWaiting(person.email);
    return next;
  });
}

export function deactivateMockUser(id: string, key: string) {
  writeFailure(usersProblemFixtures.alreadyDeactivated);
  return structuredClone(changePerson(id, key, true));
}

export function reactivateMockUser(id: string, key: string) {
  writeFailure(usersProblemFixtures.alreadyActive);
  return structuredClone(changePerson(id, key, false));
}

function resent(invitation: OrganisationInvitation): OrganisationInvitation {
  return {
    ...invitation,
    state: "waiting",
    created_at: stamp(),
    expires_at: new Date(now() + 7 * DAY_MS).toISOString(),
    allowed_actions: ["resend", "withdraw"],
  };
}

function withdrawn(invitation: OrganisationInvitation): OrganisationInvitation {
  return {
    ...invitation,
    state: "withdrawn",
    revoked_at: stamp(),
    allowed_actions: [],
  };
}

export function changeMockInvitation(
  id: string,
  key: string,
  action: "resend" | "withdraw",
): OrganisationInvitation {
  writeFailure(usersProblemFixtures.invitationNotOpen);
  const made = answers.invitations.run(key, { id, action }, () => {
    const held = mockOrganisationInvitations().find((each) => each.id === id);
    if (!held) throw missing();
    const open =
      held.state === "waiting" ||
      (action === "resend" && held.state === "expired");
    if (!open) fail(usersProblemFixtures.invitationNotOpen);
    const next = action === "resend" ? resent(held) : withdrawn(held);
    changed.invitations.set(id, next);
    return next;
  });
  return structuredClone(made);
}

export function resetMockUsers(): void {
  changed.people.clear();
  changed.invitations.clear();
  answers.people.reset();
  answers.invitations.reset();
}
// Mock only: J3's people and invitations with the rows its writes changed, keyed writes, 409s, and the failures its variants choose.
