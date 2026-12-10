import { onMockControlsChanged, problemFixtures, runMock } from "@/lib/mock";
import { scenarioFor } from "@/lib/mock/controls";

import { packCellsFor } from "../mocks/compliance-cells.fixtures";
import { compliancePacksFixtures as fixtures } from "../mocks/compliance-pack-states.fixtures";
import { packAsSeen } from "../mocks/compliance-mock-access";
import {
  memberIn,
  PACKS_SOURCE,
  packGone,
  packVariant,
  readPackPage,
  storedPack,
} from "../mocks/compliance-mock-state";
import {
  mockDecide,
  mockSaveNote,
  mockSubmit,
} from "../mocks/compliance-mock-writes";
import type { CompliancePack } from "../schemas/compliance-pack-schema";
import type { CompliancePacksService } from "./compliance-packs-service";

const CELLS_PAGE = 10;
const PARTIAL = { files_loaded: 3, files_expected: 4 };

function refusedRead() {
  if (packVariant() !== "packRateLimited") return null;
  return Promise.reject(structuredClone(problemFixtures.rateLimited));
}

function readPack(workspaceId: string, packId: string) {
  const member = memberIn(workspaceId);
  if (packVariant() === "packNotFound") packGone();
  return packAsSeen(storedPack(packId), member);
}

function marked(pack: CompliancePack): CompliancePack {
  const scenario = scenarioFor(PACKS_SOURCE);
  if (scenario === "partial")
    return { ...pack, partial: { ...PARTIAL, load_id: pack.id } };
  if (scenario === "stale") return { ...pack, stale: fixtures.listStale.stale };
  return pack;
}

function readCells(workspaceId: string, packId: string, kpi: number | null) {
  memberIn(workspaceId);
  const pack = storedPack(packId);
  const slot = kpi ?? pack.kpis[0]?.slot ?? 1;
  return { slot, cells: packCellsFor(slot) };
}

export const compliancePacksService: CompliancePacksService = {
  list: (workspaceId) =>
    refusedRead() ??
    runMock(PACKS_SOURCE, () => readPackPage(workspaceId), {
      empty: fixtures.empty,
      stale: fixtures.listStale,
    }),
  get: (workspaceId, packId) =>
    runMock(PACKS_SOURCE, () => marked(readPack(workspaceId, packId))),
  cells: (workspaceId, packId, { kpi, cursor }) => {
    if (packVariant() === "packCellsFail")
      return Promise.reject(structuredClone(problemFixtures.timeout));
    return runMock(PACKS_SOURCE, () => {
      const { slot, cells } = readCells(workspaceId, packId, kpi);
      const start = cursor ? Number(cursor) : 0;
      const end = start + CELLS_PAGE;
      const next_cursor = end < cells.length ? String(end) : null;
      const data = cells.slice(start, end);
      return { data, next_cursor, total: cells.length, kpi_slot: slot };
    });
  },
  saveCoverNote: (workspaceId, packId, text, { ifMatch }) =>
    runMock(PACKS_SOURCE, () =>
      mockSaveNote(workspaceId, packId, text, ifMatch),
    ),
  submit: (workspaceId, packId, hash, { idempotencyKey }) =>
    runMock(PACKS_SOURCE, () =>
      mockSubmit(workspaceId, packId, hash, idempotencyKey),
    ),
  decide: (workspaceId, approvalId, body) =>
    runMock(PACKS_SOURCE, () => mockDecide(workspaceId, approvalId, body)),
  subscribe: (listener) => onMockControlsChanged(listener, PACKS_SOURCE),
};
// The mock compliance packs service: G3's reads and writes on the in-memory packs, under the reports scenario and its variants.
