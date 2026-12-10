import type { WriteOptions } from "@/lib/store";

import type {
  CompliancePack,
  CompliancePackPage,
  CoverNote,
  PackApproval,
  PackCellPage,
  PackDecision,
} from "../schemas/compliance-pack-schema";

export interface PackCellsQuery {
  kpi: number | null;
  cursor: string | null;
}

export interface CompliancePacksService {
  list(workspaceId: string, cursor: string | null): Promise<CompliancePackPage>;
  get(workspaceId: string, packId: string): Promise<CompliancePack>;
  cells(
    workspaceId: string,
    packId: string,
    query: PackCellsQuery,
  ): Promise<PackCellPage>;
  saveCoverNote(
    workspaceId: string,
    packId: string,
    text: string,
    options: WriteOptions,
  ): Promise<CoverNote>;
  submit(
    workspaceId: string,
    packId: string,
    contentHash: string,
    options: Pick<WriteOptions, "idempotencyKey">,
  ): Promise<PackApproval>;
  decide(
    workspaceId: string,
    approvalId: string,
    body: PackDecision,
    options: Pick<WriteOptions, "idempotencyKey">,
  ): Promise<void>;
  subscribe?(listener: () => void): () => void;
}

export const coverNoteVersion = (pack: CompliancePack | null): string | null =>
  pack?.cover_note ? `"${pack.cover_note.version}"` : null;
// The compliance packs service (G3 §6, contract Part B): the packs, one pack, its cells, the cover note's edit, the send and the decision.
