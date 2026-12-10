"use client";

import { useStore } from "zustand";

import { useScopedStore } from "@/lib/store";

import type {
  EpisodeTriage,
  IssueTriage,
  IssueTriageBatch,
  IssueTriageUpdate,
  WorklistRow,
} from "../lib/worklist-page-types";
import {
  createTriageHeld,
  createTriageWrites,
  sendOne,
  sendTriage,
} from "../store/triage-store";
import { createAssigneesStore } from "../store/worklist-page-store";
import { useWorklistResource } from "./use-worklist-resource";

const NO_EVENTS = [] as const;

export function useTriageHeldStore() {
  return useScopedStore("worklist.triage-held", createTriageHeld);
}

export function useHeldTriage(issueId: string, fallback: IssueTriage) {
  const held = useStore(useTriageHeldStore(), (s) => s.issues[issueId]);
  return held ?? fallback;
}

export function useHeldEpisode(episodeId: string, fallback: EpisodeTriage) {
  const held = useStore(useTriageHeldStore(), (s) => s.episodes[episodeId]);
  return held ?? fallback;
}

export function useRowTriage(row: WorklistRow): IssueTriage | EpisodeTriage {
  const store = useTriageHeldStore();
  const held = useStore(store, (s) =>
    row.kind === "issue" ? s.issues[row.id] : s.episodes[row.id],
  );
  return held ?? row.triage;
}

export function useTriageWrites(workspaceId: string) {
  const writes = useScopedStore("worklist.triage-writes", createTriageWrites);
  const held = useTriageHeldStore();
  return {
    bulk: async (batch: IssueTriageBatch) => {
      const outcome = await sendTriage(writes, workspaceId, batch);
      const results = outcome.ok ? outcome.data : null;
      if (results) {
        held
          .getState()
          .put(results.results.flatMap((r) => (r.triage ? [r.triage] : [])));
        held.getState().putEpisodes(batch.episode_ids, batch.change);
      }
      return { outcome, results };
    },
    one: async (triage: IssueTriage, change: IssueTriageUpdate) => {
      const { result, answer } = await sendOne(
        writes,
        workspaceId,
        triage,
        change,
      );
      if (answer) held.getState().put([answer]);
      return { outcome: result, answer };
    },
  };
}

export function useAssignees(workspaceId: string, enabled: boolean) {
  return useWorklistResource(
    "worklist.assignees",
    () => createAssigneesStore(workspaceId),
    NO_EVENTS,
    enabled,
  );
}
// Triage for D2 and O16 (D2 §7, O16 §7): each issue's triage as last written, the bulk and single writes, and the people to assign.
