import {
  MEMBER,
  NORTH,
  ORGANISATION_ADMIN,
  SOUTH,
} from "@/lib/session/mocks/mock-directory";

import type {
  Membership,
  MembershipOptions,
  PersonContact,
  RoleOption,
} from "../schemas/workspace-access-schema";

const ROLES = {
  admin: { key: "workspace_admin", label: "Workspace admin" },
  manager: { key: "manager", label: "Manager" },
  reviewer: { key: "reviewer", label: "Reviewer" },
  engineer: { key: "engineer", label: "Engineer" },
  care: { key: "care_agent", label: "Care agent" },
  viewer: { key: "viewer", label: "Viewer" },
} satisfies Record<string, RoleOption>;

const FIELD_ROLE: RoleOption = {
  key: "field_engineer",
  label: "Field engineer",
};

const LAST_ADMIN =
  "Every workspace keeps a workspace admin. Make someone else its admin first.";

export const BILAL: PersonContact = {
  id: "019a8c62-3c4d-7e5f-8a61-728394a5b6c7",
  display_name: "Bilal Ahmed",
  email: "bilal.ahmed@example.com",
};

export const LAYLA: PersonContact = { ...ORGANISATION_ADMIN };
export const AZIZ: PersonContact = { ...MEMBER };

const SAMI: PersonContact = {
  id: "019a8c63-4d5e-7f60-9b72-8394a5b6c7d8",
  display_name: "Sami Rahman",
  email: "sami.rahman@example.com",
};

type Row = {
  serial: number;
  user: PersonContact;
  space: { id: string; name: string };
  role: RoleOption;
  day: string;
  lastAdmin?: boolean;
};

const withheld = (action: string) => ({
  action,
  code: "last_workspace_admin" as const,
  reason: LAST_ADMIN,
  required_roles: [],
});

export function membershipOf(row: Row): Membership {
  const serial = String(row.serial).padStart(2, "0");
  return {
    id: `019a8c70-1a2b-7c3d-8e4f-5a6b7c8d9e${serial}`,
    user: row.user,
    workspace: { id: row.space.id, name: row.space.name },
    role: row.role,
    started_at: `${row.day}T06:00:00Z`,
    version: "1",
    devices: [],
    allowed_actions: row.lastAdmin ? [] : ["change_role", "end"],
    withheld_actions: row.lastAdmin
      ? [withheld("change_role"), withheld("end")]
      : [],
  };
}

const sampleTelecom: Membership[] = [
  {
    serial: 1,
    user: BILAL,
    space: NORTH,
    role: ROLES.manager,
    day: "2026-11-18",
  },
  {
    serial: 2,
    user: LAYLA,
    space: NORTH,
    role: ROLES.admin,
    day: "2026-11-02",
  },
  {
    serial: 3,
    user: AZIZ,
    space: NORTH,
    role: ROLES.manager,
    day: "2026-11-03",
  },
  {
    serial: 4,
    user: AZIZ,
    space: SOUTH,
    role: ROLES.viewer,
    day: "2026-11-10",
  },
  {
    serial: 5,
    user: SAMI,
    space: SOUTH,
    role: ROLES.admin,
    day: "2026-11-09",
    lastAdmin: true,
  },
].map(membershipOf);

const FIRST = [
  "Amira",
  "Omar",
  "Huda",
  "Karim",
  "Noor",
  "Tariq",
  "Lina",
  "Yusuf",
];
const LAST = ["Saleh", "Farouk", "Nasser", "Khalil", "Mansour", "Qasim"];
const LONG_ROLES = [ROLES.engineer, ROLES.reviewer, ROLES.viewer, ROLES.care];

function longRow(index: number): Membership {
  const first = FIRST[index % FIRST.length] ?? "Amira";
  const last = LAST[Math.floor(index / FIRST.length) % LAST.length] ?? "Saleh";
  const handle = `${first}.${last}${index}`.toLowerCase();
  const serial = String(index).padStart(12, "0");
  return membershipOf({
    serial: 10 + index,
    user: {
      id: `019a8d00-0000-7000-8000-${serial}`,
      display_name: `${first} ${last}`,
      email: `${handle}@example.com`,
    },
    space: index < 30 ? NORTH : SOUTH,
    role: LONG_ROLES[index % LONG_ROLES.length] ?? ROLES.viewer,
    day: `2026-10-${String((index % 28) + 1).padStart(2, "0")}`,
  });
}

export const membershipsFixtures = {
  sampleTelecom,
  long: [...sampleTelecom, ...Array.from({ length: 55 }, (_, i) => longRow(i))],
  empty: [] as Membership[],
};

const MVP_ROLES = [
  ROLES.admin,
  ROLES.manager,
  ROLES.reviewer,
  ROLES.engineer,
  ROLES.care,
  ROLES.viewer,
];

const north = { ...NORTH, role_options: MVP_ROLES };
const south = { ...SOUTH, role_options: MVP_ROLES };
const pick = ({ id, name, role_options }: typeof north) => ({
  id,
  name,
  role_options,
});

export const membershipOptionsFixtures = {
  sampleTelecom: { workspaces: [pick(north), pick(south)] },
  fieldOn: {
    workspaces: [
      pick({
        ...north,
        role_options: [
          ...MVP_ROLES.slice(0, 4),
          FIELD_ROLE,
          ...MVP_ROLES.slice(4),
        ],
      }),
      pick(south),
    ],
  },
} satisfies Record<string, MembershipOptions>;

export const candidatesFixtures = {
  southRegion: [LAYLA, BILAL],
  none: [] as PersonContact[],
};
// I2's fixtures (I2 §6): Sample Telecom's five memberships, a long list of 60, the form's options and the people to add.
