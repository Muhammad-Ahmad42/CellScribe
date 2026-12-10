import { asAppError, type AppError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { CauseFamilyPage, Fact, FactRowPage } from "../lib/worklist-types";
import { causesService, factsService } from "../services";

export type RowsOutcome =
  { ok: true; page: FactRowPage } | { ok: false; error: AppError };

export function createFactStore(
  workspaceId: string,
  factId: string,
): ResourceStore<Fact> {
  return createResourceStore(
    async () => ({ data: await factsService.getFact(workspaceId, factId) }),
    { isEmpty: () => false },
  );
}

export async function fetchMoreRows(
  workspaceId: string,
  factId: string,
  cursor: string | null,
): Promise<RowsOutcome> {
  try {
    const page = await factsService.listRows(workspaceId, factId, cursor);
    return { ok: true, page };
  } catch (error) {
    return { ok: false, error: asAppError(error) };
  }
}

export function createCausesStore(
  workspaceId: string,
): ResourceStore<CauseFamilyPage> {
  return createResourceStore(
    async () => ({ data: await causesService.listCauses(workspaceId) }),
    { isEmpty: (page) => page.data.length === 0 },
  );
}
// O5's and O8's stores: a fact read once, its further rows on request, and the workspace's cause list.
