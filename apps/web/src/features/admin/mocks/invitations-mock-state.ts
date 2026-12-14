import { now } from "@/lib/clock";
import { appError } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";
import { scenarioFor, variantFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";
import { mockCreatedWorkspaces } from "@/lib/session/mocks/mock-created";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { mockMember } from "@/lib/session/mocks/mock-member";

import type {
  Invitation,
  InvitationPage,
  InvitationsSend,
  InvitationsSent,
  MembershipOptions,
} from "../schemas/invitation-schema";
import {
  type InvitationOptionsFixture,
  invitationOptionsFixtures,
} from "./invitation-options.fixtures";
import {
  invitationOf,
  invitationsAllStates,
  invitationsLong,
  invitationsSetup,
} from "./invitations.fixtures";
import { usersProblemFixtures } from "./users-problems.fixtures";

const SOURCE = "admin";
const MEMBERS = ["bilal.ahmed@example.com"];
const answers = createMockIdempotency<InvitationsSent>();
const mock = { sent: [] as Invitation[], made: 0 };

const REFUSALS = {
  sendError: problemFixtures.unavailable,
  sendRateLimited: problemFixtures.rateLimited,
  sendForbidden: problemFixtures.forbidden,
  sendFresh: usersProblemFixtures.mfaRequired,
} as const;

const OPTIONS: Readonly<Record<string, InvitationOptionsFixture>> = {
  optionsFieldOn: "fieldOn",
  optionsOneWorkspace: "oneWorkspace",
};

export function mockOptions(): MembershipOptions {
  if (scenarioFor(SOURCE) === "partial") {
    throw structuredClone(problemFixtures.unavailable);
  }
  const named = OPTIONS[variantFor(SOURCE) ?? ""] ?? "sampleTelecom";
  const { workspaces } = structuredClone(invitationOptionsFixtures[named]);
  const role_options = workspaces[0]?.role_options ?? [];
  const made = mockCreatedWorkspaces().map(({ id, name }) => ({
    id,
    name,
    role_options,
  }));
  return { workspaces: [...workspaces, ...made] };
}

function baseItems(): Invitation[] {
  const variant = variantFor(SOURCE);
  if (variant === "long") return invitationsLong.data;
  return (variant === "allStates" ? invitationsAllStates : invitationsSetup)
    .data;
}

export function mockInvitationItems(workspaceId: string): Invitation[] {
  const items = [...mock.sent, ...baseItems()];
  return items.filter(({ workspace_id }) => workspace_id === workspaceId);
}

function withheld(workspaceId: string): InvitationPage["withheld_actions"] {
  if (mockMember(workspaceId)?.can("settings.manage")) return [];
  return [
    {
      action: "open_setup",
      code: "missing_capability",
      reason: "Back to setup needs the Workspace admin role.",
      required_roles: ["Workspace admin"],
    },
  ];
}

export function mockInvitationPage(
  workspaceId: string,
  limit: number,
  cursor: string | null,
): InvitationPage {
  const items = mockInvitationItems(workspaceId);
  const start = Number(cursor?.replace("offset-", "") ?? 0) || 0;
  const end = start + limit;
  return {
    data: structuredClone(items.slice(start, end)),
    next_cursor: end < items.length ? `offset-${end}` : null,
    withheld_actions: withheld(workspaceId),
  };
}

function refusal(body: InvitationsSend, options: MembershipOptions) {
  const fields: Record<string, string[]> = {};
  const codes: Record<string, string[]> = {};
  const mark = (pointer: string, code: string, detail: string) => {
    fields[pointer] = [detail];
    codes[pointer] = [code];
  };
  body.invitations.forEach((person, row) => {
    const email = person.email.trim().toLowerCase();
    person.workspace_ids.forEach((id, place) => {
      const space = options.workspaces.find((each) => each.id === id);
      const pointer = `invitations.${row}.workspace_ids.${place}`;
      const waiting = mockInvitationItems(id).some(
        (each) =>
          each.email.toLowerCase() === email && each.state === "waiting",
      );
      if (!space) return;
      if (!space.role_options.some(({ key }) => key === person.role)) {
        mark(`invitations.${row}.role`, "role_not_offered", "Not offered.");
      } else if (id === NORTH.id && MEMBERS.includes(email)) {
        mark(pointer, "already_member", "Already works here.");
      } else if (waiting) {
        mark(pointer, "invitation_waiting", "Already waiting.");
      }
    });
  });
  if (Object.keys(codes).length === 0) return null;
  return appError("validation", {
    status: 422,
    title: "The request is not valid",
    traceId: "4bf92f3577b34da6a3ce929d0e0e4736",
    fields,
    codes,
  });
}

function create(body: InvitationsSend, options: MembershipOptions) {
  const created = body.invitations.flatMap((person) =>
    person.workspace_ids.flatMap((id) => {
      const space = options.workspaces.find((each) => each.id === id);
      const role = space?.role_options.find(({ key }) => key === person.role);
      if (!space || !role) return [];
      mock.made += 1;
      return [
        invitationOf({
          index: 1000 + mock.made,
          email: person.email.trim(),
          role: role.label,
          state: "waiting",
          createdAt: new Date(now()).toISOString(),
          workspace: space,
        }),
      ];
    }),
  );
  mock.sent = [...created, ...mock.sent];
  return { data: created };
}

export function sendMockInvitations(
  organisationId: string,
  body: InvitationsSend,
  idempotencyKey: string,
): InvitationsSent {
  const variant = variantFor(SOURCE) ?? "";
  const refused = REFUSALS[variant as keyof typeof REFUSALS];
  if (refused) throw structuredClone(refused);
  const made = answers.run(idempotencyKey, { organisationId, body }, () => {
    const options = mockOptions();
    const failure = refusal(body, options);
    if (failure) throw failure;
    return create(body, options);
  });
  if (variant === "sendTimeout") throw structuredClone(problemFixtures.timeout);
  return structuredClone(made);
}

export const mockSentInvitations = (): readonly Invitation[] => mock.sent;

export function resetMockInvitations(): void {
  mock.sent = [];
  mock.made = 0;
  answers.reset();
}
// Mock only: one invitations state for the list, the options and the send, with row checks, an Idempotency-Key and the toolbar's variants.
