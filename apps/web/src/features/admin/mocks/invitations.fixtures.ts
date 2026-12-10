import { appError } from "@/lib/errors";
import { NORTH, SOUTH } from "@/lib/session/mocks/mock-directory";

import type {
  Invitation,
  InvitationPage,
  InvitationsSend,
  InvitationsSent,
} from "../schemas/invitation-schema";

const TRACE = "4bf92f3577b34da6a3ce929d0e0e4736";
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

export const invitationId = (index: number) =>
  `019a8c63-0000-7000-8000-${index.toString(16).padStart(12, "0")}`;

const iso = (time: number) => new Date(time).toISOString();

type Seed = Pick<Invitation, "email" | "role" | "state"> & {
  index: number;
  createdAt: string;
  acceptedAt?: string;
  revokedAt?: string;
  workspace?: { id: string; name: string };
};

export function invitationOf(seed: Seed): Invitation {
  const created = Date.parse(seed.createdAt);
  const workspace = seed.workspace ?? NORTH;
  return {
    id: invitationId(seed.index),
    workspace_id: workspace.id,
    workspace_name: workspace.name,
    email: seed.email,
    role: seed.role,
    state: seed.state,
    created_at: seed.createdAt,
    expires_at: iso(created + 7 * DAY_MS),
    accepted_at:
      seed.state === "joined"
        ? (seed.acceptedAt ?? iso(created + 3 * HOUR_MS))
        : null,
    revoked_at:
      seed.state === "withdrawn"
        ? (seed.revokedAt ?? iso(created + 2 * HOUR_MS))
        : null,
  };
}

const page = (data: Invitation[], next: string | null = null) =>
  ({ data, next_cursor: next, withheld_actions: [] }) satisfies InvitationPage;

const SETUP: Seed[] = [
  {
    index: 1,
    email: "sara.nasser@example.com",
    role: "Engineer",
    state: "waiting",
    createdAt: "2026-11-18T05:40:00Z",
  },
  {
    index: 2,
    email: "omer.farooq@example.com",
    role: "Reviewer",
    state: "waiting",
    createdAt: "2026-11-18T05:40:00Z",
  },
  {
    index: 3,
    email: "bilal.ahmed@example.com",
    role: "Manager",
    state: "joined",
    createdAt: "2026-11-17T06:00:00Z",
    acceptedAt: "2026-11-18T08:20:00Z",
  },
];

const ALL_STATES: Seed[] = [
  ...SETUP.slice(0, 2),
  {
    index: 4,
    email: "yusuf.rahman@example.com",
    role: "Viewer",
    state: "withdrawn",
    createdAt: "2026-11-17T09:00:00Z",
    revokedAt: "2026-11-18T07:05:00Z",
  },
  {
    index: 3,
    email: "bilal.ahmed@example.com",
    role: "Manager",
    state: "joined",
    createdAt: "2026-11-16T06:00:00Z",
    acceptedAt: "2026-11-18T08:20:00Z",
  },
  {
    index: 5,
    email: "nadia.karim@example.com",
    role: "Care agent",
    state: "expired",
    createdAt: "2026-11-03T06:00:00Z",
  },
];

const STATES = [
  "waiting",
  "waiting",
  "joined",
  "expired",
  "withdrawn",
] as const;
const ROLES = ["Engineer", "Reviewer", "Manager", "Viewer", "Care agent"];

function longRow(index: number): Invitation {
  const start = Date.parse("2026-11-18T05:40:00Z");
  return invitationOf({
    index: 100 + index,
    email: `member.${String(index + 1).padStart(2, "0")}@example.com`,
    role: ROLES[index % ROLES.length] ?? "Viewer",
    state: STATES[index % STATES.length] ?? "waiting",
    createdAt: iso(start - index * 6 * HOUR_MS),
  });
}

export const LONG_COUNT = 60;

export const invitationsSetup = page(SETUP.map(invitationOf));
export const invitationsEmpty = page([]);
export const invitationsAllStates = page(ALL_STATES.map(invitationOf));
export const invitationsLong = page(
  Array.from({ length: LONG_COUNT }, (_, index) => longRow(index)),
);

export const invitationsSendRequest: InvitationsSend = {
  invitations: [
    {
      email: "hina.example@example.com",
      role: "engineer",
      workspace_ids: [NORTH.id],
    },
    {
      email: "zara.example@example.com",
      role: "viewer",
      workspace_ids: [NORTH.id, SOUTH.id],
    },
  ],
};

const SENT_AT = "2026-11-18T05:40:00Z";

export const invitationsSent: InvitationsSent = {
  data: [
    { index: 11, email: "hina.example@example.com", role: "Engineer" },
    { index: 12, email: "zara.example@example.com", role: "Viewer" },
    {
      index: 13,
      email: "zara.example@example.com",
      role: "Viewer",
      workspace: SOUTH,
    },
  ].map((seed) =>
    invitationOf({ ...seed, state: "waiting", createdAt: SENT_AT }),
  ),
};

export const invitationsRowErrors = appError("validation", {
  status: 422,
  title: "The request is not valid",
  traceId: TRACE,
  fields: {
    "invitations.0.workspace_ids.0": [
      "An invitation to North region is already waiting for this address.",
    ],
    "invitations.1.workspace_ids.0": [
      "This person already works in North region.",
    ],
  },
  codes: {
    "invitations.0.workspace_ids.0": ["invitation_waiting"],
    "invitations.1.workspace_ids.0": ["already_member"],
  },
});
// B6's and O12's fixtures, all fake and against the reference morning: the lists, the send request and its answer, and the refused rows.
