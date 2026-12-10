"use client";

import { useMemo } from "react";

import { useRead } from "@/lib/reads";
import { useScopedStore } from "@/lib/store";

import { ssoSource } from "../store/sso-store";
import { useUsersContext } from "./use-users-context";

export function useSsoSettings() {
  const { organisationId, zone } = useUsersContext();
  const id = organisationId ?? "none";
  const source = useMemo(() => ssoSource(id), [id]);
  const view = useRead(source, organisationId !== null);
  const store = useScopedStore(source.key, source.create);
  return { ...view, store, organisationId: id, zone };
}
// J5's read of the settings (J5 §6): opened once per visit from the organisation's registry, with the store its writes go through.
