import { onMockControlsChanged, runMock } from "@/lib/mock";

import type { WorklistQuery } from "../lib/worklist-page-types";
import { assigneesNorth } from "../mocks/filter-options.fixtures";
import { failIf, read, SOURCE, variant } from "../mocks/mock-reads";
import { mockTriage, mockUpdateTriage } from "../mocks/triage-writes";
import { worklistPage } from "../mocks/worklist-page-mock";
import { worklistPageFixtures as pages } from "../mocks/worklist-page.fixtures";
import type { WorklistPageService } from "./worklist-page-service";

const CHANGE_AFTER_MS = 1500;

function frame() {
  if (variant() === "worklistStale") return pages.worklistStale;
  if (variant() === "worklistNoRun") return pages.worklistNoRun;
  return pages.worklist17Nov;
}

function page(query: WorklistQuery) {
  if (query.cursor) failIf("worklistPageFails");
  const shown = worklistPage(frame(), query);
  return variant() === "worklistNoRun"
    ? { ...shown, data: [], total: 0, next_cursor: null }
    : shown;
}

const none = (query: WorklistQuery) => ({
  ...worklistPage(pages.worklistQuietDay, query),
  data: [],
  total: 0,
  next_cursor: null,
});

export const worklistPageService: WorklistPageService = {
  listWorklist: (workspaceId, query) =>
    read(workspaceId, () => page(query), {
      empty: none(query),
      partial: worklistPage(pages.worklistPartial, query),
      stale: worklistPage(pages.worklistStale, query),
    }),
  triageIssues: (workspaceId, batch, options) =>
    read(workspaceId, () => mockTriage(batch, options.idempotencyKey)),
  updateTriage: (workspaceId, issueId, change, options) =>
    read(workspaceId, () =>
      mockUpdateTriage(issueId, change, options.idempotencyKey),
    ),
  listAssignees: () => runMock(SOURCE, () => structuredClone(assigneesNorth)),
  subscribe: (listener) => onMockControlsChanged(listener),
  onChanged: (listener) => {
    if (variant() !== "worklistChanged") return () => undefined;
    const timer = setTimeout(listener, CHANGE_AFTER_MS);
    return () => clearTimeout(timer);
  },
};
// The mock worklist page service: North's ranked day as the scenario shapes it, the triage writes kept in memory, and the triage team.
