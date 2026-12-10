import { SOUTH } from "@/lib/session/mocks/mock-directory";

import type { Invitation } from "../schemas/invitation-schema";
import type {
  OrganisationInvitation,
  OrganisationInvitationPage,
} from "../schemas/users-schema";
import { invitationOf } from "./invitations.fixtures";
import { LAYLA_REF } from "./users.fixtures";

type Seed = Parameters<typeof invitationOf>[0];

const HOUR_MS = 60 * 60 * 1000;

export function organisationInvitationOf(
  invitation: Invitation,
): OrganisationInvitation {
  const { state } = invitation;
  const open = state === "waiting" || state === "expired";
  return {
    ...invitation,
    invited_by: LAYLA_REF,
    allowed_actions: [
      ...(open ? (["resend"] as const) : []),
      ...(state === "waiting" ? (["withdraw"] as const) : []),
    ],
    withheld_actions: [],
  };
}

const of = (seed: Seed) => organisationInvitationOf(invitationOf(seed));

const SARA: Seed = {
  index: 1,
  email: "sara.nasser@example.com",
  role: "Engineer",
  state: "waiting",
  createdAt: "2026-11-18T05:40:00Z",
};
const OMER: Seed = {
  index: 2,
  email: "omer.farooq@example.com",
  role: "Reviewer",
  state: "waiting",
  createdAt: "2026-11-18T05:40:00Z",
};
const BILAL: Seed = {
  index: 3,
  email: "bilal.ahmed@example.com",
  role: "Manager",
  state: "joined",
  createdAt: "2026-11-17T06:00:00Z",
  acceptedAt: "2026-11-18T08:20:00Z",
};
const MUHAMMAD: Seed = {
  index: 6,
  email: "muhammad.aziz@example.com",
  role: "Viewer",
  state: "joined",
  createdAt: "2026-11-09T06:00:00Z",
  acceptedAt: "2026-11-10T06:00:00Z",
  workspace: SOUTH,
};
const YUSUF: Seed = {
  index: 4,
  email: "yusuf.rahman@example.com",
  role: "Viewer",
  state: "withdrawn",
  createdAt: "2026-11-17T09:00:00Z",
  revokedAt: "2026-11-18T07:05:00Z",
};
const NADIA: Seed = {
  index: 5,
  email: "nadia.karim@example.com",
  role: "Care agent",
  state: "expired",
  createdAt: "2026-11-08T06:00:00Z",
};

const page = (data: OrganisationInvitation[]): OrganisationInvitationPage => ({
  data,
  next_cursor: null,
  total: data.length,
});

const STATES = ["waiting", "joined", "expired", "withdrawn"] as const;
const ROLES = ["Engineer", "Reviewer", "Manager", "Viewer", "Care agent"];

function longRow(index: number): OrganisationInvitation {
  const number = String(index + 1).padStart(2, "0");
  return of({
    index: 200 + index,
    email: `invitee.${number}@example.com`,
    role: ROLES[index % ROLES.length] ?? "Viewer",
    state: STATES[index % STATES.length] ?? "waiting",
    createdAt: new Date(
      Date.parse("2026-11-18T05:40:00Z") - index * 6 * HOUR_MS,
    ).toISOString(),
    ...(index % 2 ? { workspace: SOUTH } : {}),
  });
}

export const USERS_INVITATIONS_LONG_COUNT = 60;

export const usersInvitationsFixtures = {
  organisation: page([SARA, OMER, BILAL, MUHAMMAD].map(of)),
  allStates: page([SARA, OMER, YUSUF, BILAL, MUHAMMAD, NADIA].map(of)),
  empty: page([]),
  long: page(
    Array.from({ length: USERS_INVITATIONS_LONG_COUNT }, (_, i) => longRow(i)),
  ),
} satisfies Record<string, OrganisationInvitationPage>;
// J3's invitations fixtures, all fake and sent by Layla Haddad: the organisation's four, every state, none, and 60 for paging.
