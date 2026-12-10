import type { Fact, FactRowPage } from "../lib/worklist-types";

export interface FactsService {
  getFact(workspaceId: string, factId: string): Promise<Fact>;
  listRows(
    workspaceId: string,
    factId: string,
    cursor: string | null,
  ): Promise<FactRowPage>;
}
// The facts service (O5): one computed fact with its chain and first rows, and the next page of its source rows.
