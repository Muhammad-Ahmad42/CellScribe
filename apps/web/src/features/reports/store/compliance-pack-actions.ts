import type { WriteOutcome } from "@/lib/store";

import type {
  CompliancePack,
  PackDecision,
} from "../schemas/compliance-pack-schema";
import { compliancePacksService } from "../services";
import type { PackStore } from "./compliance-pack-store";

const NOTHING: WriteOutcome<CompliancePack> = { ok: true, data: null };

export async function saveCoverNote(
  store: PackStore,
  workspaceId: string,
  text: string,
  version: string | null,
): Promise<WriteOutcome<CompliancePack>> {
  const pack = store.getState().resource.data;
  if (!pack) return NOTHING;
  return store.getState().write(
    "coverNote",
    async (options) => {
      await compliancePacksService.saveCoverNote(
        workspaceId,
        pack.id,
        text,
        options,
      );
      const read = await compliancePacksService.get(workspaceId, pack.id);
      const note = read.cover_note;
      return { data: read, version: note ? `"${note.version}"` : null };
    },
    { version, body: text },
  );
}

export async function submitPack(
  store: PackStore,
  workspaceId: string,
): Promise<WriteOutcome<CompliancePack>> {
  const pack = store.getState().resource.data;
  if (!pack) return NOTHING;
  const outcome = await store.getState().write(
    "submit",
    async ({ idempotencyKey }) => {
      await compliancePacksService.submit(
        workspaceId,
        pack.id,
        pack.content_hash,
        { idempotencyKey },
      );
      return { data: await compliancePacksService.get(workspaceId, pack.id) };
    },
    { version: null, body: pack.content_hash },
  );
  if (!outcome.ok && outcome.error.status === 409) {
    await store.getState().refresh();
  }
  return outcome;
}

export async function decidePack(
  store: PackStore,
  workspaceId: string,
  body: PackDecision,
): Promise<WriteOutcome<CompliancePack>> {
  const pack = store.getState().resource.data;
  const approvalId = pack?.approval?.id;
  if (!pack || !approvalId) return NOTHING;
  const outcome = await store.getState().write(
    `decide:${body.decision}`,
    async ({ idempotencyKey }) => {
      await compliancePacksService.decide(workspaceId, approvalId, body, {
        idempotencyKey,
      });
      return { data: await compliancePacksService.get(workspaceId, pack.id) };
    },
    { version: null, body },
  );
  if (!outcome.ok && [409, 412].includes(outcome.error.status ?? 0)) {
    await store.getState().refresh();
  }
  return outcome;
}
// G3's writes: the cover note's save with the version it opened on, the send for approval and the decision, each with its own key.
