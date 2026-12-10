import { type AppError, asAppError } from "@/lib/errors";

import type {
  Membership,
  MembershipCreate,
} from "../schemas/workspace-access-schema";
import { membershipsService } from "../services";
import {
  MEMBERSHIPS_PAGE_SIZE,
  type MembershipListStore,
  type MembershipMoreStore,
} from "./memberships-store";

export type MembershipOutcome<T> =
  { ok: true; value: T } | { ok: false; error: AppError };

export async function showMoreMemberships(
  store: MembershipListStore,
  more: MembershipMoreStore,
): Promise<number> {
  const before = store.getState().resource.data;
  if (!before?.nextCursor || more.getState().status === "loading") return 0;
  more.setState({ status: "loading", error: null });
  const held = before.items.length;
  more.setState({ wanted: held + MEMBERSHIPS_PAGE_SIZE });
  await store.getState().refresh();
  const { resource } = store.getState();
  if (resource.error) {
    more.setState({ status: "error", error: resource.error, wanted: held });
    return 0;
  }
  more.setState({ status: "idle" });
  return Math.max(0, (resource.data?.items.length ?? held) - held);
}

async function run<T>(
  store: MembershipListStore,
  intent: string,
  body: unknown,
  call: (options: Parameters<typeof membershipsService.add>[2]) => Promise<T>,
  version?: string,
): Promise<MembershipOutcome<T>> {
  const held: { answer?: T } = {};
  const outcome = await store.getState().write(
    intent,
    async (options) => {
      held.answer = await call(options);
      return null;
    },
    { body, ...(version === undefined ? {} : { version }) },
  );
  if (!outcome.ok) return outcome;
  return held.answer === undefined
    ? { ok: false, error: asAppError(null) }
    : { ok: true, value: held.answer };
}

export function addMembership(
  store: MembershipListStore,
  organisationId: string,
  body: MembershipCreate,
) {
  return run(store, "add", body, (options) =>
    membershipsService.add(organisationId, body, options),
  );
}

export function changeMembershipRole(
  store: MembershipListStore,
  organisationId: string,
  row: Membership,
  role: string,
) {
  return run(
    store,
    `role:${row.id}`,
    { role },
    (options) =>
      membershipsService.changeRole(organisationId, row.id, role, options),
    `"${row.version}"`,
  );
}

export function endMembership(
  store: MembershipListStore,
  organisationId: string,
  row: Membership,
) {
  return run(store, `end:${row.id}`, { id: row.id }, (options) =>
    membershipsService.end(organisationId, row.id, options),
  );
}
// I2's actions on its list store: "Show more", and the add, role change and removal, each keyed once per press and read back after.
