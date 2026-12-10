"use client";

import { createElement } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { createChunk } from "@/lib/chunks";

import type { SchedulesWords } from "../lib/schedules-words";
import type { AlertRule, Schedule } from "../schemas/schedules-schema";
import type { AlertRulesStore, SchedulesStore } from "../store/schedules-store";

export type Editing =
  | { kind: "schedule"; item: Schedule | null }
  | { kind: "rule"; item: AlertRule | null };

export type SchedulesDrawerProps = {
  workspaceId: string;
  words: SchedulesWords;
  zone: string;
  now: number;
  fromSetup: boolean;
  scheduleStore: SchedulesStore;
  ruleStore: AlertRulesStore;
  onClose: () => void;
  onOpenLists: () => void;
  onBackToSetup: () => void;
};

type OpenerProps = SchedulesDrawerProps & { editing: Editing | null };

const body = createChunk<SchedulesDrawerProps & { editing: Editing }>(
  async () => (await import("./schedules-drawer-body")).SchedulesDrawerBody,
);

export function SchedulesDrawer(props: OpenerProps) {
  const { editing } = props;
  const view = useOpenedPart(body, {
    open: editing !== null,
    failed: props.words.form.chunkFailed,
    onFailed: props.onClose,
  });
  if (!editing || !view) return null;
  return createElement(view, { ...props, editing });
}
// J12's drawer over the page (B69): its code loads on the first open; a failed load says so in a toast and closes.
