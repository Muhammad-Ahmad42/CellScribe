import { type AppError, appError, signalFailure } from "@/lib/errors";
import { now } from "@/lib/clock";
import { onMockControlsChanged, problemFixtures, runMock } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";
import { mockMember } from "@/lib/session/mocks/mock-member";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { searchCells } from "../mocks/changes-cells.fixtures";
import { kpisNorth } from "../mocks/changes-kpis.fixtures";
import { accessOf, allChanges, pageOf } from "../mocks/changes-mock-read";
import { registerChange, registerRefusal } from "../mocks/changes-mock-write";
import type { ChangesVariant } from "../mocks/changes-variants";
import type { ChangesService } from "./changes-service";

const SOURCE = "changes";

const NOT_FOUND = appError("not_found", {
  status: 404,
  title: "Not found",
  traceId: "6e8a0c2e4b6d8f0a2c4e6b8d0f2a4c6e",
});

const variant = () => variantFor(SOURCE) as ChangesVariant | null;

function fail(problem: AppError): never {
  const thrown = structuredClone(problem);
  signalFailure(thrown, { url: null, method: null, source: SOURCE });
  throw thrown;
}

function member(workspaceId: string) {
  const found = workspaceId === NORTH.id ? mockMember(workspaceId) : null;
  return found ?? fail(NOT_FOUND);
}

export const changesService: ChangesService = {
  listChanges: (workspaceId, filters) => {
    const read = (noneMatch: boolean) => {
      const who = member(workspaceId);
      const access = accessOf(who.can("changes.register"));
      return pageOf(allChanges(noneMatch), filters, access);
    };
    return runMock(
      SOURCE,
      () => {
        if (filters.cursor && variant() === "changesMoreFails") {
          fail(problemFixtures.timeout);
        }
        return read(variant() === "changesNoneMatch");
      },
      {
        empty: pageOf([], filters, accessOf(member(workspaceId).can("changes.register"))),
      },
    );
  },
  registerChange: (workspaceId, body, { idempotencyKey }) =>
    runMock(SOURCE, () => {
      const who = member(workspaceId);
      const refusal = registerRefusal(variant());
      if (refusal) fail(refusal);
      const by = { id: who.userId, name: who.userName };
      const row = registerChange(idempotencyKey, body, by, now());
      return { id: row.id, summary: row.summary };
    }),
  searchCells: (workspaceId, query) =>
    runMock(SOURCE, () => {
      member(workspaceId);
      if (variant() === "changesCellSearchFails") fail(problemFixtures.timeout);
      return searchCells(query);
    }),
  listKpis: (workspaceId) =>
    runMock(SOURCE, () => {
      member(workspaceId);
      return structuredClone(kpisNorth);
    }),
  subscribe: (listener) => onMockControlsChanged(listener, SOURCE),
};
// The mock changes service: North's changes by verdict and page, the register, the cell search and the KPIs; 404 for another workspace.
