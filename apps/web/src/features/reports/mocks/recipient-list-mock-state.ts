import { appError } from "@/lib/errors";
import { getMockControls, variantFor } from "@/lib/mock/controls";
import { capabilitiesOf, rolePreset } from "@/lib/session/mocks/role-presets";

import type {
  ListChange,
  ListDetail,
  ListMember,
  Withheld,
} from "../schemas/recipient-list-admin-schema";
import {
  LIST_IDS,
  listFixtures,
  membersFixtures,
  regulatorFixture,
  YOU,
} from "./recipient-list-admin.fixtures";
import {
  closedChanges,
  ownPending,
  ranPending,
} from "./recipient-list-change.fixtures";
import { manyLists } from "./recipient-list-many";

export const LISTS_SOURCE = "reports";

type MockLists = {
  seed: string;
  lists: Map<string, ListDetail>;
  members: Map<string, ListMember[]>;
  changes: Map<string, ListChange>;
};

let held: MockLists | null = null;

export const listVariant = () => variantFor(LISTS_SOURCE);

function seedOf(): string {
  return `${listVariant() ?? ""}|${getMockControls().release}`;
}

function seeded(seed: string): MockLists {
  const variant = listVariant();
  const own = variant === "recipientListOwnChange";
  const alone = variant === "recipientListNoOtherAdmin";
  const extra = variant === "listsV1" ? [regulatorFixture] : [];
  const many = variant === "recipientListMany" ? manyLists() : [];
  const all = [...listFixtures, ...extra, ...many].map((each) =>
    structuredClone(each),
  );
  const pending = [
    ranPending(),
    ...(own || alone ? [ownPending(alone ? 0 : 2)] : []),
  ];
  const lists = new Map(all.map((each) => [each.id, each]));
  for (const change of pending) {
    const list = lists.get(change.list_id);
    if (list) list.status = "waiting_for_approval";
  }
  return {
    seed,
    lists,
    members: new Map(Object.entries(structuredClone(membersFixtures))),
    changes: new Map(
      [...pending, ...closedChanges()].map((each) => [each.id, each]),
    ),
  };
}

export function mockLists(): MockLists {
  const seed = seedOf();
  if (!held || held.seed !== seed) held = seeded(seed);
  return held;
}

export const resetMockLists = () => {
  held = null;
};

export function capabilities(): readonly string[] {
  const { rolePreset: preset, release } = getMockControls();
  const { role } = rolePreset(preset);
  return role ? capabilitiesOf(role, release, "workspace") : [];
}

export const withheld = (
  action: string,
  code: Withheld["code"],
  reason: string,
): Withheld => ({
  action,
  code,
  reason,
  required_roles: code === "missing_capability" ? ["Workspace admin"] : [],
});

export const notFound = (title: string) =>
  appError("not_found", { status: 404, title });

export const pendingOf = (state: MockLists, listId: string) =>
  [...state.changes.values()].find(
    (each) => each.list_id === listId && each.state === "pending",
  ) ?? null;

export const isYou = (id: string) => id === YOU.id;

export { LIST_IDS };
// Mock only: J11's lists, members and changes in memory, seeded from the chosen variant and release, and the role's capabilities.
