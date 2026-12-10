import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  CellSeries,
  Issue,
  Note,
  SeriesQuery,
} from "../lib/worklist-types";
import { cellSeriesService, issuesService, notesService } from "../services";

const missingMark = (issue: Issue) =>
  issue.stale
    ? { lastArrivedAt: issue.stale.last_file_at, expectedBy: null }
    : null;

export function createIssueStore(
  workspaceId: string,
  issueId: string,
): ResourceStore<Issue> {
  return createResourceStore(
    async () => {
      const issue = await issuesService.getIssue(workspaceId, issueId);
      return { data: issue, stale: missingMark(issue) };
    },
    { isEmpty: () => false, invalidatedBy: issuesService.subscribe },
  );
}

export function createNoteStore(
  workspaceId: string,
  noteId: string,
): ResourceStore<Note> {
  return createResourceStore(
    async () => {
      const { data, version } = await notesService.getNote(workspaceId, noteId);
      return { data, version };
    },
    {
      isEmpty: (note) => note.state === "none",
      invalidatedBy: notesService.subscribe,
    },
  );
}

export function createSeriesStore(
  workspaceId: string,
  query: SeriesQuery,
): ResourceStore<CellSeries> {
  return createResourceStore(
    async () => ({
      data: await cellSeriesService.getSeries(workspaceId, query),
    }),
    {
      isEmpty: (series) => series.points.length === 0,
      invalidatedBy: cellSeriesService.subscribe,
    },
  );
}
// D4's stores (06 §6.4): the issue with its stale mark, the note with its version for If-Match, and the cell's series by period.
