"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { hrefFor } from "@/lib/navigation";
import { useZoneClock } from "@/lib/reads";

import type { ChangeRegistered } from "../schemas/changes-schema";
import { type ChangeList, changeListKey } from "../store/changes-list-store";
import { useChanges } from "./use-changes";
import { useChangesQuery } from "./use-changes-query";

const OPENER = "[data-changes-register-button]";

function useHeld(list: ChangeList | null): ChangeList | null {
  const [held, setHeld] = useState<ChangeList | null>(null);
  if (list && list !== held) setHeld(list);
  return list ?? held;
}

function focusOpener() {
  requestAnimationFrame(() => {
    document.querySelector<HTMLElement>(OPENER)?.focus();
  });
}

export function useChangesScreen(workspaceId: string) {
  const router = useRouter();
  const query = useChangesQuery();
  const changes = useChanges(workspaceId, query.filters);
  const { zone } = useZoneClock(workspaceId);
  const list = useHeld(changes.resource.data);
  const [formOpen, setFormOpen] = useState(false);
  const key = changeListKey(workspaceId, query.filters);
  const withheld = list?.withheld_actions.find((w) => w.action === "register");
  const canRegister = Boolean(list?.allowed_actions.includes("register"));
  const closeForm = () => {
    setFormOpen(false);
    focusOpener();
  };
  const registered = (change: ChangeRegistered) => {
    void changes.refresh();
    const changeId = change.id;
    router.push(hrefFor("changes.verification", { workspaceId, changeId }));
  };
  return {
    ...{ query, changes, zone, list, key, withheld, canRegister },
    ...{ formOpen, openForm: () => setFormOpen(true), closeForm, registered },
  };
}

export type ChangesScreen = ReturnType<typeof useChangesScreen>;
// D9's screen state (D9 §6, §7): the address, the changes, the zone, who may register, the form open or closed, and D10 after a register.
