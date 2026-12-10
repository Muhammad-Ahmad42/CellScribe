"use client";

import { useMemo } from "react";

import { pickWorkspace, useLastWorkspace } from "@/lib/navigation";
import { useRead } from "@/lib/reads";
import { useMe, useSessionScope } from "@/lib/session";

import { deploymentSource } from "../store/deployment-store";

const FALLBACK_ZONE = "UTC";

export function useDeployment() {
  const scope = useSessionScope();
  const organisationId =
    scope && "organisationId" in scope ? scope.organisationId : "";
  const source = useMemo(
    () => deploymentSource(organisationId),
    [organisationId],
  );
  const read = useRead(source, organisationId !== "");
  const me = useMe();
  const workspace = pickWorkspace(me, null, useLastWorkspace());
  return {
    organisationId,
    ...read,
    workspaceId: workspace?.id ?? null,
    zone: workspace?.time_zone ?? FALLBACK_ZONE,
    canOpenHealth:
      workspace?.capabilities.includes("service_health.read") ?? false,
    isMember: workspace !== null,
  };
}
// J17's read of the organisation's deployment, with the last workspace's zone and whether it may open service health (J17 §6, §7).
