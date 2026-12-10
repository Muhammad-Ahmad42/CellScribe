import { asAppError } from "@/lib/errors";
import type { ReadSource } from "@/lib/reads";
import {
  createResourceStore,
  type ResourceStore,
  type WriteOutcome,
} from "@/lib/store";

import type {
  GrantDuration,
  SupportAccess,
  SupportGrant,
  SupportGrantCreate,
} from "../schemas/support-grants-schema";
import { supportGrantsService } from "../services";

export type SupportAccessStore = ResourceStore<SupportAccess>;

async function readAccess(workspaceId: string, signal: AbortSignal) {
  const context = { signal };
  const [staff, active, past] = await Promise.all([
    supportGrantsService.staff(workspaceId, context),
    supportGrantsService.list(workspaceId, "active", null, context),
    supportGrantsService.list(workspaceId, "past", null, context),
  ]);
  const data: SupportAccess = {
    staff,
    active: active.data,
    past: past.data,
    pastCursor: past.next_cursor,
    withheld: active.withheld_actions,
  };
  return { data };
}

export function supportAccessSource(
  workspaceId: string,
): ReadSource<SupportAccess> {
  return {
    key: `admin.supportAccess:${workspaceId}`,
    events: ["reset"],
    create: () =>
      createResourceStore<SupportAccess>(
        ({ signal }) => readAccess(workspaceId, signal),
        { invalidatedBy: supportGrantsService.subscribe },
      ),
  };
}

export async function showMorePast(
  store: SupportAccessStore,
  workspaceId: string,
) {
  const cursor = store.getState().resource.data?.pastCursor;
  if (!cursor) return { ok: true as const };
  try {
    const page = await supportGrantsService.list(workspaceId, "past", cursor);
    const { resource } = store.getState();
    if (!resource.data) return { ok: true as const };
    const past = [...resource.data.past, ...page.data];
    const data = { ...resource.data, past, pastCursor: page.next_cursor };
    store.setState({ resource: { ...resource, data } });
    return { ok: true as const };
  } catch (failure) {
    return { ok: false as const, error: asAppError(failure) };
  }
}

type Outcome = Promise<WriteOutcome<SupportAccess>>;

export function grantAccess(
  store: SupportAccessStore,
  workspaceId: string,
  body: SupportGrantCreate,
): Outcome {
  return store.getState().write(
    "support.grant",
    async (options) => {
      await supportGrantsService.grant(workspaceId, body, options);
      return null;
    },
    { version: null, body },
  );
}

export function extendAccess(
  store: SupportAccessStore,
  workspaceId: string,
  grant: SupportGrant,
  hours: GrantDuration,
): Outcome {
  return store.getState().write(
    `support.extend:${grant.id}`,
    async (options) => {
      await supportGrantsService.extend(workspaceId, grant.id, hours, options);
      return null;
    },
    { version: String(grant.version), body: { hours } },
  );
}

export function endAccess(
  store: SupportAccessStore,
  workspaceId: string,
  grant: SupportGrant,
): Outcome {
  return store.getState().write(
    `support.end:${grant.id}`,
    async (options) => {
      await supportGrantsService.end(workspaceId, grant.id, options);
      return null;
    },
    { version: String(grant.version) },
  );
}
// J21's support access in the workspace's registry: staff, active and past grants together, more past access, and the three writes.
