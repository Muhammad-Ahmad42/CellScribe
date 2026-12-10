"use client";

import { useState } from "react";

import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import { focusVisit } from "../lib/visits-focus";
import type { VisitsWords } from "../lib/visits-words";
import type { Visit, VisitPerson } from "../schemas/visits-schema";
import { assignVisit } from "../store/visits-actions";
import type { VisitsListStore } from "../store/visits-store";

type AssignInput = {
  store: VisitsListStore;
  workspaceId: string;
  words: VisitsWords;
  onAnnounce: (message: string) => void;
};

export function useAssignVisit(input: AssignInput) {
  const { store, workspaceId, words, onAnnounce } = input;
  const { show } = useToast();
  const [changed, setChanged] = useState(false);
  const alert = (message: string, retry?: () => void) =>
    show({
      tone: "alert",
      message,
      action: retry ? { label: words.assign.retry, onAct: retry } : undefined,
    });
  const fail = (error: AppError, visit: Visit, person: VisitPerson) => {
    const refresh = () => void store.getState().refresh();
    if (error.status === 409) {
      const name = visit.assignee?.name ?? words.card.notAssigned;
      alert(fillTemplate(words.assign.hasSessions, { name }));
      return refresh();
    }
    if (error.status === 412) {
      setChanged(true);
      return refresh();
    }
    if (error.kind === "rate_limited") {
      const seconds = String(error.retryAfter ?? 0);
      return alert(fillTemplate(words.assign.rateLimited, { seconds }));
    }
    alert(words.assign.failed, () => void assign(visit, person));
  };
  const assign = async (visit: Visit, person: VisitPerson) => {
    setChanged(false);
    const outcome = await assignVisit(store, workspaceId, visit, person.id);
    if (!outcome.ok) return fail(outcome.error, visit, person);
    const values = { name: person.name, code: visit.site.code };
    const message = fillTemplate(words.assign.done, values);
    show({ tone: "status", message });
    onAnnounce(fillTemplate(words.announce.assigned, { name: person.name }));
    focusVisit(visit.id);
  };
  return { assign, changed, dismissChanged: () => setChanged(false) };
}
// K13's assign (K13 §7): one keyed, versioned write, its toast and focus, the 409 and 412 and 429 copy, and a Retry on any other failure.
