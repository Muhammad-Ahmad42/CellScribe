"use client";

import { useRead } from "@/lib/reads";
import { useScopedStore } from "@/lib/store";

import { preferencesSource } from "../store/notification-preferences-store";

export function useNotificationPreferences(workspaceId: string | null) {
  const source = preferencesSource(workspaceId ?? "none");
  const view = useRead(source, workspaceId !== null);
  const store = useScopedStore(source.key, source.create);
  return { ...view, store };
}
// J2's read (J2 §6): the choices of the workspace being edited, opened once per visit, with its store for the save.
