"use client";

import { useEffect } from "react";

import { useConfirmLeave } from "@/lib/unsaved";

import { focusKind, focusPlan } from "../lib/visits-focus";
import type { VisitsFormWords } from "../lib/visits-form-words";
import type { Visit, VisitKind } from "../schemas/visits-schema";
import { usePlanVisitForm } from "./use-plan-visit-form";
import { usePlanVisitSend } from "./use-plan-visit-send";
import {
  useFieldPeople,
  useTestPoints,
  useVisitCellSearch,
  useVisitFormChoices,
} from "./use-visit-choices";

export type PlanVisitConfig = {
  workspaceId: string;
  words: VisitsFormWords;
  today: string;
  zone: string;
  changeId: string | null;
  onChange: (changeId: string | null) => void;
  onPlanned: (visit: Visit) => void;
  onClose: () => void;
};

function useCancel(dirty: boolean, drop: () => void, close: () => void) {
  const confirmLeave = useConfirmLeave();
  return async () => {
    if (dirty && !(await confirmLeave("leave"))) return;
    drop();
    close();
    focusPlan();
  };
}

export function usePlanVisit(config: PlanVisitConfig) {
  const { workspaceId, words, today, zone, changeId } = config;
  const state = usePlanVisitForm({ words, today, changeId });
  const { form, values, set, dirty } = state;
  const choices = useVisitFormChoices(workspaceId, true);
  const people = useFieldPeople(workspaceId);
  const search = useVisitCellSearch(workspaceId);
  const wanted = values.kind === "change" && values.changeId;
  const points = useTestPoints(
    workspaceId,
    wanted || null,
    values.cells.map(({ id }) => id),
  );
  const send = usePlanVisitSend({
    ...{ workspaceId, form, words, zone },
    pointIds: points.resource.data?.data.map(({ id }) => id) ?? [],
    people: people.resource.data?.data ?? [],
    dropDraft: state.dropDraft,
    onPlanned: config.onPlanned,
  });
  useEffect(() => focusKind(), []);
  const chooseKind = (kind: VisitKind) => {
    set("kind", kind);
    if (kind === "change" && !values.reason.trim()) {
      set("reason", words.change.reasonFill);
    }
    if (kind !== "change") config.onChange(null);
  };
  const chooseChange = (id: string) => {
    set("changeId", id);
    config.onChange(id || null);
  };
  const cancel = useCancel(dirty, state.dropDraft, config.onClose);
  return {
    ...{ form, values, set, choices, people, search, points, send },
    ...{ chooseKind, chooseChange, cancel },
  };
}

export type PlanVisit = ReturnType<typeof usePlanVisit>;
// K13's plan form as one hook (K13 §7): its values, choices, test points and send, with Kind and Change setting the address.
