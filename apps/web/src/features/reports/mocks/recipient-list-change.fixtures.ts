import { mockContentHash } from "@/lib/mock";

import type { ListChange } from "../schemas/recipient-list-admin-schema";
import { ALI, LIST_IDS, YOU } from "./recipient-list-admin.fixtures";

export const CHANGE_IDS = {
  ranPending: "019a9c10-1111-7a01-8b01-0c0d0e0f1a01",
  ownPending: "019a9c10-2222-7a02-8b02-0c0d0e0f1a02",
  rejected: "019a9c10-3333-7a03-8b03-0c0d0e0f1a03",
  expired: "019a9c10-4444-7a04-8b04-0c0d0e0f1a04",
  withdrawn: "019a9c10-5555-7a05-8b05-0c0d0e0f1a05",
} as const;

type ChangeSeed = Pick<
  ListChange,
  | "id"
  | "list_id"
  | "list_name"
  | "adds"
  | "removes"
  | "proposed_by"
  | "requested_at"
>;

export function changeOf(seed: ChangeSeed, approverCount = 2): ListChange {
  return {
    ...seed,
    state: "pending",
    base_version: 3,
    rename: null,
    closed_at: null,
    content_hash: mockContentHash(seed.id),
    approval: {
      id: seed.id.replace("019a9c10", "019a9c20"),
      status: "pending",
      decided_by: null,
      decided_at: null,
      reason_label: null,
      approver_count: approverCount,
    },
    allowed_actions: [],
    withheld_actions: [],
  };
}

export const ranPending = (): ListChange =>
  changeOf({
    id: CHANGE_IDS.ranPending,
    list_id: LIST_IDS.ran,
    list_name: "RAN optimisation",
    adds: [{ address: "hina.example@example.com", name: "Hina Example" }],
    removes: ["bilal.ahmed@example.com"],
    proposed_by: ALI,
    requested_at: "2026-11-18T05:12:00Z",
  });

export const ownPending = (approverCount: number): ListChange =>
  changeOf(
    {
      id: CHANGE_IDS.ownPending,
      list_id: LIST_IDS.optimisation,
      list_name: "Optimisation team",
      adds: [{ address: "field.team@example.com", name: "Field team" }],
      removes: [],
      proposed_by: YOU,
      requested_at: "2026-11-18T05:20:00Z",
    },
    approverCount,
  );

type Closing = {
  id: string;
  state: ListChange["state"];
  at: string;
  by: typeof YOU | null;
  reason: string | null;
};

function closed({ id, state, at, by, reason }: Closing): ListChange {
  const change = changeOf({
    id,
    list_id: LIST_IDS.transport,
    list_name: "Transport team",
    adds: [
      { address: "transport.ops@operator.example", name: "Transport ops" },
    ],
    removes: [],
    proposed_by: ALI,
    requested_at: "2026-11-14T06:00:00Z",
  });
  const status = state === "rejected" ? "decided" : "expired";
  const approval = {
    ...change.approval,
    status,
    decided_by: by,
    decided_at: by ? at : null,
    reason_label: reason,
  } as const;
  return { ...change, state, closed_at: at, approval };
}

export const closedChanges = (): ListChange[] => [
  closed({
    id: CHANGE_IDS.rejected,
    state: "rejected",
    at: "2026-11-15T07:05:00Z",
    by: YOU,
    reason: "The address is wrong",
  }),
  closed({
    id: CHANGE_IDS.expired,
    state: "expired",
    at: "2026-11-17T06:00:00Z",
    by: null,
    reason: null,
  }),
  closed({
    id: CHANGE_IDS.withdrawn,
    state: "withdrawn",
    at: "2026-11-16T10:30:00Z",
    by: null,
    reason: null,
  }),
];
// J11's change fixtures (J11 §6, §8): Ali Example's waiting change, your own, and a rejected, an expired and a withdrawn one.
