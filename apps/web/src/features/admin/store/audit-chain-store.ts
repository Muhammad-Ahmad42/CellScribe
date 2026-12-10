import type { ReadSource } from "@/lib/reads";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { AuditChain, AuditEventDetail } from "../schemas/audit-schema";
import { auditService } from "../services";

export function auditChainSource(workspaceId: string): ReadSource<AuditChain> {
  return {
    key: `admin.auditChain:${workspaceId}`,
    events: ["job.progress", "reset"],
    create: () =>
      createResourceStore<AuditChain>(
        async ({ signal }) => ({
          data: await auditService.chain(workspaceId, { signal }),
        }),
        { invalidatedBy: auditService.subscribe },
      ),
  };
}

export function verifyAuditChain(
  store: ResourceStore<AuditChain>,
  workspaceId: string,
) {
  return store.getState().write("audit.verify", async (options) => {
    await auditService.verify(workspaceId, options);
    return null;
  });
}

export function auditEventSource(
  workspaceId: string,
  seq: number,
): ReadSource<AuditEventDetail> {
  return {
    key: `admin.auditEvent:${workspaceId}:${seq}`,
    events: [],
    create: () =>
      createResourceStore<AuditEventDetail>(async ({ signal }) => ({
        data: await auditService.get(workspaceId, seq, { signal }),
      })),
  };
}
// J14's chain summary, refreshed on job progress and reset, its check sent once per key (J14 §7), and one event's read for the drawer.
