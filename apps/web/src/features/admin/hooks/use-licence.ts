"use client";

import { useMemo } from "react";

import { pickWorkspace, useLastWorkspace } from "@/lib/navigation";
import { useRead } from "@/lib/reads";
import { useMe, useSessionScope } from "@/lib/session";
import { useScopedStore } from "@/lib/store";

import { licenceSource } from "../store/licence-store";

const FALLBACK_ZONE = "UTC";

export function useLicence() {
  const scope = useSessionScope();
  const organisationId =
    scope && "organisationId" in scope ? scope.organisationId : "";
  const source = useMemo(() => licenceSource(organisationId), [organisationId]);
  const read = useRead(source, organisationId !== "");
  const store = useScopedStore(source.key, source.create);
  const me = useMe();
  const workspace = pickWorkspace(me, null, useLastWorkspace());
  const organisation = me?.organisations.find(
    (each) => each.id === organisationId,
  );
  return {
    organisationId,
    store,
    ...read,
    zone: workspace?.time_zone ?? FALLBACK_ZONE,
    canSeeUsage: organisation?.capabilities.includes("usage.read") ?? false,
  };
}
// J19's read of the organisation's licence, with the store its install goes through, the last workspace's zone and whether usage may open.
