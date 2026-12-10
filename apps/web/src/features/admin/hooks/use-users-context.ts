"use client";

import { now } from "@/lib/clock";
import { zoneOffset } from "@/lib/format";
import { pickWorkspace, useLastWorkspace } from "@/lib/navigation";
import { useMe, useSessionScope } from "@/lib/session";
import * as z from "@/lib/zod";

const organisationIdSchema = z.uuid();

export function useUsersContext() {
  const scope = useSessionScope();
  const parsed = organisationIdSchema.safeParse(
    scope && "organisationId" in scope ? scope.organisationId : null,
  );
  const organisationId = parsed.success ? parsed.data : null;
  const me = useMe();
  const workspace = pickWorkspace(me, null, useLastWorkspace());
  const zone = workspace?.time_zone ?? "UTC";
  const organisation = me?.organisations.find(
    ({ id }) => id === organisationId,
  );
  return {
    organisationId,
    organisationName: organisation?.name ?? "",
    meId: me?.user.id ?? null,
    zone,
    offset: zoneOffset(zone, now()),
  };
}
// The organisation J3 reads, from the scope when well formed, with its name, the signed-in ID and the last workspace's zone.
