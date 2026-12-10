import { createStore, type StoreApi } from "zustand";

import {
  createResourceStore,
  type ResourceStore,
  type WriteOutcome,
} from "@/lib/store";

import type {
  EpisodeTriage,
  IssueTriage,
  IssueTriageBatch,
  IssueTriageResults,
  IssueTriageUpdate,
} from "../lib/worklist-page-types";
import { worklistPageService } from "../services";

export type TriageHeld = {
  issues: Readonly<Record<string, IssueTriage>>;
  episodes: Readonly<Record<string, EpisodeTriage>>;
  put(list: readonly IssueTriage[]): void;
  putEpisodes(ids: readonly string[], change: IssueTriageUpdate): void;
};

export function createTriageHeld(): StoreApi<TriageHeld> {
  return createStore<TriageHeld>()((set) => ({
    issues: {},
    episodes: {},
    put: (list) =>
      set((state) => ({
        issues: {
          ...state.issues,
          ...Object.fromEntries(list.map((item) => [item.issue_id, item])),
        },
      })),
    putEpisodes: (ids, change) =>
      set((state) => ({
        episodes: {
          ...state.episodes,
          ...Object.fromEntries(
            ids.map((id) => [
              id,
              {
                state: change.state,
                assignee: null,
                allowed_actions: ["assign", "watch"],
                withheld_actions: [],
              } satisfies EpisodeTriage,
            ]),
          ),
        },
      })),
  }));
}

export function createTriageWrites(): ResourceStore<IssueTriageResults | null> {
  return createResourceStore(async () => ({ data: null }), {
    isEmpty: () => false,
  });
}

export function sendTriage(
  writes: ResourceStore<IssueTriageResults | null>,
  workspaceId: string,
  batch: IssueTriageBatch,
): Promise<WriteOutcome<IssueTriageResults | null>> {
  return writes.getState().write(
    "triage",
    async (options) => ({
      data: await worklistPageService.triageIssues(workspaceId, batch, options),
    }),
    { version: null, body: batch },
  );
}

export function sendOne(
  writes: ResourceStore<IssueTriageResults | null>,
  workspaceId: string,
  triage: IssueTriage,
  change: IssueTriageUpdate,
) {
  let answer: IssueTriage | null = null;
  const outcome = writes.getState().write(
    `triage:${triage.issue_id}`,
    async (options) => {
      answer = await worklistPageService.updateTriage(
        workspaceId,
        triage.issue_id,
        change,
        options,
      );
      return null;
    },
    { version: String(triage.version), body: change },
  );
  return outcome.then((result) => ({
    result,
    answer: answer as IssueTriage | null,
  }));
}
// The triage stores (D2 §6, O16 §6): each issue's triage as the last write answered it, shared by D2's rows and O16, and the writes.
