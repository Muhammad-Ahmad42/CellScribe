import { MEMBER, ORGANISATION_ADMIN } from "@/lib/session/mocks/mock-directory";

import type { LibraryAction } from "../schemas/library-action-schema";

const you = { id: MEMBER.id, name: MEMBER.display_name };
const layla = {
  id: ORGANISATION_ADMIN.id,
  name: ORGANISATION_ADMIN.display_name,
};

const base = {
  hints: [],
  written_by: you,
  created_at: "2026-11-12T07:30:00Z",
  updated_by: null,
  updated_at: null,
  retired_at: null,
  retired_by: null,
  version: 1,
  allowed_actions: [],
  withheld_actions: [],
} satisfies Partial<LibraryAction>;

const checkLink: LibraryAction = {
  ...base,
  id: "019a7b30-5f6a-7b7c-8d8e-9f0a1b2c3d01",
  cause_code: "x2_link_fault",
  title: "Check the X2 transport link on ring R-12",
  owner: "Transport team",
  reference: "procedure TR-07",
};

const holdChanges: LibraryAction = {
  ...base,
  id: "019a7b30-5f6a-7b7c-8d8e-9f0a1b2c3d02",
  cause_code: "x2_link_fault",
  title: "Hold parameter changes on the ring until the link is cleared",
  owner: "RAN optimisation",
  reference: null,
};

const addRelation: LibraryAction = {
  ...base,
  id: "019a7b30-5f6a-7b7c-8d8e-9f0a1b2c3d03",
  cause_code: "missing_neighbour",
  title: "Add the missing neighbour relation",
  owner: "RAN optimisation",
  reference: null,
  hints: [
    {
      parameter: "handover_offset",
      text: "Check the offset after the relation is added; change it only if handovers still fail",
    },
  ],
  written_by: layla,
  updated_by: you,
  updated_at: "2026-11-17T06:50:00Z",
  version: 2,
};

const resetLink: LibraryAction = {
  ...base,
  id: "019a7b30-5f6a-7b7c-8d8e-9f0a1b2c3d04",
  cause_code: "x2_link_fault",
  title: "Reset the X2 link",
  owner: "Transport team",
  reference: null,
  retired_at: "2026-11-15T09:10:00Z",
  retired_by: you,
  version: 2,
};

const orphan: LibraryAction = {
  ...base,
  id: "019a7b30-5f6a-7b7c-8d8e-9f0a1b2c3d05",
  cause_code: "backhaul_microwave_fade",
  title: "Check the microwave link's fade margin",
  owner: "Transmission team",
  reference: "procedure TX-03",
};

const CAUSES = ["x2_link_fault", "missing_neighbour", "uplink_interference"];
const OWNERS = ["Transport team", "RAN optimisation", "Field operations"];

function longAction(index: number): LibraryAction {
  const number = String(index + 1).padStart(2, "0");
  return {
    ...base,
    id: `019a7b31-0000-7000-8000-0000000000${number}`,
    cause_code: CAUSES[index % CAUSES.length] ?? "x2_link_fault",
    title: `Check site ${number} against the cause's checklist`,
    owner: OWNERS[index % OWNERS.length] ?? "Transport team",
    reference: index % 2 === 0 ? `procedure TR-${number}` : null,
  };
}

export const actionLibraryFixtures = {
  exportActions: [checkLink, holdChanges],
  withHints: [checkLink, holdChanges, addRelation],
  withRetired: [checkLink, holdChanges, resetLink],
  orphaned: [checkLink, holdChanges, orphan],
  long: Array.from({ length: 60 }, (_, index) => longAction(index)),
  empty: [] as LibraryAction[],
};
// Mock only: J13's library (J13 §6; N15 open): the export's two X2 actions, a hint, a retired action, one cause gone, 60 actions, none.
