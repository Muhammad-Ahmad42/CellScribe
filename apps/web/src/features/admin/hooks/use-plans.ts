"use client";

import { useMemo } from "react";

import { useRead } from "@/lib/reads";
import { useScopedStore } from "@/lib/store";

import { plansSource } from "../store/plans-store";
import { useUsersContext } from "./use-users-context";

export function usePlans() {
  const { organisationId, zone } = useUsersContext();
  const id = organisationId ?? "none";
  const source = useMemo(() => plansSource(id), [id]);
  const view = useRead(source, organisationId !== null);
  const store = useScopedStore(source.key, source.create);
  return {
    ...view,
    store,
    organisationId: id,
    enabled: organisationId !== null,
    zone,
  };
}
// J18's read of the subscription (J18 §6): opened once per visit from the organisation's registry, with the store its writes go through.
