"use client";

import { now } from "@/lib/clock";
import type { ZoneClock } from "@/lib/format";
import { useLastWorkspace } from "@/lib/navigation";
import { useCan, useMe } from "@/lib/session";

const FALLBACK_ZONE = "UTC";

export function useAccessContext(organisationId: string) {
  const me = useMe();
  const last = useLastWorkspace();
  const workspaces = me?.workspaces ?? [];
  const home =
    workspaces.find(({ id }) => id === last) ??
    workspaces.find((each) => each.organisation_id === organisationId);
  const organisation = me?.organisations.find(
    ({ id }) => id === organisationId,
  );
  const clock: ZoneClock = {
    zone: home?.time_zone ?? FALLBACK_ZONE,
    now: now(),
  };
  return {
    clock,
    userId: me?.user.id ?? null,
    organisationName: organisation?.name ?? "",
    canInvite: useCan("users.manage"),
  };
}

export type AccessContext = ReturnType<typeof useAccessContext>;
// I2's view of the session (I2 §6): the last workspace's zone (UTC without one), the signed-in ID, the organisation and the invite link.
