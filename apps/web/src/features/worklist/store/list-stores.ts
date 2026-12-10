import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  EpisodePage,
  IssuePage,
  NotePage,
  Severity,
} from "../lib/worklist-types";
import { episodesService, issuesService, notesService } from "../services";

export const TOP_ISSUES_LIMIT = 5;
export const RUN_ISSUES_LIMIT = 8;
export const ALL_ISSUES_LIMIT = 200;

export type RunIssuesQuery = {
  runId: string;
  severity: Severity | null;
  group: string | null;
  all: boolean;
};

export type RunNotes = { page: NotePage; anyNotes: boolean };

const pageIsEmpty = (page: { data: unknown[] }) => page.data.length === 0;

export function createTopIssuesStore(
  workspaceId: string,
): ResourceStore<IssuePage> {
  return createResourceStore(
    async () => ({
      data: await issuesService.listIssues(workspaceId, {
        onePerEpisode: true,
        limit: TOP_ISSUES_LIMIT,
      }),
    }),
    { isEmpty: pageIsEmpty, invalidatedBy: issuesService.subscribe },
  );
}

async function allPages(workspaceId: string, query: RunIssuesQuery) {
  const base = {
    runId: query.runId,
    severity: query.severity,
    group: query.group,
  };
  const limit = query.all ? ALL_ISSUES_LIMIT : RUN_ISSUES_LIMIT;
  const first = await issuesService.listIssues(workspaceId, { ...base, limit });
  let { data, next_cursor: cursor } = first;
  while (query.all && cursor) {
    const next = await issuesService.listIssues(workspaceId, {
      ...base,
      limit,
      cursor,
    });
    data = [...data, ...next.data];
    cursor = next.next_cursor;
  }
  return { ...first, data, next_cursor: cursor };
}

export function createRunIssuesStore(
  workspaceId: string,
  query: RunIssuesQuery,
): ResourceStore<IssuePage> {
  return createResourceStore(
    async () => ({ data: await allPages(workspaceId, query) }),
    { isEmpty: pageIsEmpty, invalidatedBy: issuesService.subscribe },
  );
}

export function createRunNotesStore(
  workspaceId: string,
  runId: string,
): ResourceStore<RunNotes> {
  return createResourceStore(
    async () => {
      const page = await notesService.listNotes(workspaceId, {
        runId,
        state: "waiting",
        limit: ALL_ISSUES_LIMIT,
      });
      if (page.data.length > 0) return { data: { page, anyNotes: true } };
      const any = await notesService.listNotes(workspaceId, {
        runId,
        limit: 1,
      });
      return { data: { page, anyNotes: any.data.length > 0 } };
    },
    {
      isEmpty: (notes) => notes.page.data.length === 0,
      invalidatedBy: notesService.subscribe,
    },
  );
}

export function createEpisodesStore(
  workspaceId: string,
  runId: string,
): ResourceStore<EpisodePage> {
  return createResourceStore(
    async () => ({
      data: await episodesService.listEpisodes(workspaceId, runId),
    }),
    { isEmpty: pageIsEmpty, invalidatedBy: episodesService.subscribe },
  );
}
// The worklist's list stores (P155, one per card): D1's top five, E6's ranked issues (top 8 or all), its waiting notes and its episodes.
