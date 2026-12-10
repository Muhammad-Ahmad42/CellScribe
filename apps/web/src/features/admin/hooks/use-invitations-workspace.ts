"use client";

import { useSessionScope, useWorkspace } from "@/lib/session";
import * as z from "@/lib/zod";

const workspaceIdSchema = z.uuid();

export function useInvitationsWorkspace() {
  const scope = useSessionScope();
  const parsed = workspaceIdSchema.safeParse(
    scope && "workspaceId" in scope ? scope.workspaceId : null,
  );
  const workspaceId = parsed.success ? parsed.data : null;
  const workspace = useWorkspace(workspaceId ?? "");
  return {
    workspaceId,
    organisationId: workspace?.organisation_id ?? null,
    workspaceName: workspace?.name ?? "",
    zone: workspace?.time_zone ?? "UTC",
  };
}
// The workspace B6 reads, from the session scope only and only when it is a well-formed ID, with its organisation, name and zone.
