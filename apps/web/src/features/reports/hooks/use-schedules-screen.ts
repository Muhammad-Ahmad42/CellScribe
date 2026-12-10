"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { hrefFor } from "@/lib/navigation";
import { useRead } from "@/lib/reads";

import type { Editing } from "../components/schedules-drawer";
import type { SchedulesWords } from "../lib/schedules-words";
import type { WithheldAction } from "../schemas/schedules-schema";
import { scheduleGroupsSource } from "../store/schedules-store";
import { useSchedulesPage } from "./use-schedules-page";
import { useSchedulesPause } from "./use-schedules-pause";

type Page = ReturnType<typeof useSchedulesPage>;
type Withheld = { withheld_actions: WithheldAction[] } | null | undefined;

const createReason = (page: Withheld) =>
  page?.withheld_actions.find(({ action }) => action === "create")?.reason;

function useCreate(
  workspaceId: string,
  page: Page,
  words: SchedulesWords,
  open: (editing: Editing) => void,
) {
  const groups = useRead(scheduleGroupsSource(workspaceId));
  const withheld = createReason(
    page.schedules.resource.data ?? page.rules.resource.data,
  );
  const noGroups = groups.resource.status === "empty";
  const onRules = page.tab === "alert-rules";
  const blocked = onRules && noGroups ? words.rules.noGroups : undefined;
  return {
    label: onRules ? words.rules.create : words.schedules.create,
    allowed: withheld === undefined && blocked === undefined,
    reason: withheld ?? blocked,
    viewOnly: withheld !== undefined,
    onCreate: () => open({ kind: onRules ? "rule" : "schedule", item: null }),
  };
}

export function useSchedulesScreen(workspaceId: string, words: SchedulesWords) {
  const page = useSchedulesPage(workspaceId);
  const router = useRouter();
  const [editing, setEditing] = useState<Editing | null>(null);
  const { zone, now } = page.clock;
  const stores = {
    scheduleStore: page.scheduleStore,
    ruleStore: page.ruleStore,
  };
  const pause = useSchedulesPause({ workspaceId, words, zone, now, ...stores });
  const create = useCreate(workspaceId, page, words, setEditing);
  const go = (href: string) => router.push(href);
  const drawer = {
    ...{ workspaceId, words, zone, now, editing, ...stores },
    fromSetup: page.fromSetup,
    onClose: () => setEditing(null),
    onOpenLists: () => {
      setEditing(null);
      go(hrefFor("settings.recipientLists", { workspaceId }));
    },
    onBackToSetup: () => go(hrefFor("setup.checklist", { workspaceId })),
  };
  return { page, pause, create, drawer, setEditing, zone, now };
}
// J12's screen controls (J12 §7): the reads, the open drawer, pause and resume, and the header's create with the API's withheld reason.
