import { MEMBER } from "@/lib/session/mocks/mock-directory";

import type {
  SupportGrant,
  SupportPerson,
  SupportStaff,
  WithheldAction,
} from "../schemas/support-grants-schema";

const TEAM = "CellScribe support";

export const DANIEL: SupportPerson = {
  id: "019a6f50-3a1b-7c2d-8e3f-4a5b6c7d8e01",
  display_name: "Daniel Reyes",
  team_label: TEAM,
};

export const AMIRA: SupportPerson = {
  id: "019a6f50-3a1b-7c2d-8e3f-4a5b6c7d8e02",
  display_name: "Amira Haddad",
  team_label: TEAM,
};

export const YOU = { id: MEMBER.id, name: MEMBER.display_name };

const grant = (
  id: string,
  grantee: SupportPerson,
  rest: Partial<SupportGrant> & Pick<SupportGrant, "starts_at" | "ends_at">,
): SupportGrant => ({
  id,
  grantee,
  granted_by: YOU,
  reason: "Check why the 17 Nov file shows 12 missing cell-days",
  state: "active",
  revoked_at: null,
  revoked_by: null,
  last_used_at: null,
  version: 1,
  allowed_actions: ["extend", "end"],
  withheld_actions: [],
  ...rest,
});

export const active = grant("019a8e10-5b2c-7d3e-8f4a-5b6c7d8e9f01", DANIEL, {
  starts_at: "2026-11-18T05:10:00Z",
  ends_at: "2026-11-19T05:10:00Z",
  last_used_at: "2026-11-18T05:32:00Z",
});

const past = [
  grant("019a8e10-5b2c-7d3e-8f4a-5b6c7d8e9f02", DANIEL, {
    reason: "Look at the 10 Nov load that stopped at the mapping step",
    starts_at: "2026-11-10T11:00:00Z",
    ends_at: "2026-11-11T11:00:00Z",
    state: "ended",
    revoked_at: "2026-11-10T13:20:00Z",
    revoked_by: YOU,
    last_used_at: "2026-11-10T12:48:00Z",
    allowed_actions: [],
  }),
  grant("019a8e10-5b2c-7d3e-8f4a-5b6c7d8e9f03", AMIRA, {
    reason: "Check the PSCell change counters after the vendor upgrade",
    starts_at: "2026-11-03T06:00:00Z",
    ends_at: "2026-11-04T06:00:00Z",
    state: "expired",
    last_used_at: "2026-11-03T09:15:00Z",
    allowed_actions: [],
  }),
];

const older = Array.from({ length: 14 }, (_, index) =>
  grant(`019a8e10-5b2c-7d3e-8f4a-5b6c7d8e9${String(index + 10)}`, AMIRA, {
    reason: `Review the October report run number ${index + 1}`,
    starts_at: `2026-10-${String(28 - index).padStart(2, "0")}T06:00:00Z`,
    ends_at: `2026-10-${String(29 - index).padStart(2, "0")}T06:00:00Z`,
    state: "expired",
    allowed_actions: [],
  }),
);

const WITHHELD = (action: string): WithheldAction => ({
  action,
  code: "missing_capability",
  reason: "Workspace admins grant support access",
  required_roles: ["Workspace admin"],
});

export const supportGrantsFixtures = {
  active: [active],
  none: [] as SupportGrant[],
  past,
  manyPast: [...past, ...older],
  withheldRow: {
    ...active,
    allowed_actions: [],
    withheld_actions: [WITHHELD("extend"), WITHHELD("end")],
  } satisfies SupportGrant,
  withheldPage: [WITHHELD("grant")],
};

export const supportStaffFixtures = {
  saas: { mode: "available", people: [DANIEL, AMIRA] },
  noneSetUp: { mode: "none_set_up", people: [] },
  airGapped: { mode: "air_gapped", people: [] },
} satisfies Record<string, SupportStaff>;
// J21's support fixtures (J21 §6): two CellScribe support people, Daniel's active grant, past access, and the withheld forms.
