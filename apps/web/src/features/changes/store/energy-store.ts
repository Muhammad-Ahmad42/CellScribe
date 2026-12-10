import { appError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  EnergyCandidate,
  EnergySavingPage,
  EnergySendResult,
  EnergySort,
} from "../schemas/energy-schema";
import { energyService } from "../services";

const PAGE_SIZE = 200;
const MAX_PAGES = 10;

export type EnergyList = Omit<EnergySavingPage, "data" | "next_cursor"> & {
  rows: EnergyCandidate[];
};

export type EnergyListStore = ResourceStore<EnergyList>;
export type EnergySendStore = ResourceStore<EnergySendResult>;

export const energyListKey = (workspaceId: string, sort: EnergySort) =>
  `changes.energy:${workspaceId}:${sort}`;

export const energySendKey = (workspaceId: string) =>
  `changes.energy.send:${workspaceId}`;

async function readAll(
  workspaceId: string,
  sort: EnergySort,
  signal: AbortSignal,
): Promise<EnergyList> {
  const rows: EnergyCandidate[] = [];
  let cursor: string | undefined;
  for (let page = 1; ; page += 1) {
    const answer = await energyService.listEnergySavings(
      workspaceId,
      { sort, cursor, limit: PAGE_SIZE },
      { signal },
    );
    const { data, next_cursor, ...rest } = answer;
    rows.push(...data);
    if (!next_cursor || page === MAX_PAGES) return { ...rest, rows };
    cursor = next_cursor;
  }
}

export function createEnergyListStore(
  workspaceId: string,
  sort: EnergySort,
): EnergyListStore {
  return createResourceStore<EnergyList>(
    async ({ signal }) => ({
      data: await readAll(workspaceId, sort, signal),
    }),
    {
      isEmpty: (list) => list.rows.length === 0,
      invalidatedBy: energyService.subscribe,
    },
  );
}

export function createEnergySendStore(): EnergySendStore {
  return createResourceStore<EnergySendResult>(
    async () => {
      throw appError("defect", { title: "A proposal has nothing to read." });
    },
    { isEmpty: () => false },
  );
}

export function sendCandidate(
  store: EnergySendStore,
  workspaceId: string,
  candidateId: string,
) {
  const body = { candidate_id: candidateId };
  return store.getState().write(
    "send",
    async (options) => ({
      data: await energyService.createChangeProposal(
        workspaceId,
        body,
        options,
      ),
    }),
    { version: null, body },
  );
}
// D13's stores (D13 §6, §7): every candidate by cell, and the keyed send of one candidate for approval.
