import type { ReadSource } from "@/lib/reads";
import { createResourceStore } from "@/lib/store";

import type { QuarantinedEmail } from "../schemas/quarantine-schema";
import { quarantineService } from "../services";

export function heldEmailSource(
  workspaceId: string,
  emailId: string,
): ReadSource<QuarantinedEmail> {
  return {
    key: `emailAgent.heldEmail:${workspaceId}:${emailId}`,
    events: ["quarantine.changed", "reset"],
    create: () =>
      createResourceStore<QuarantinedEmail>(
        async ({ signal }) => ({
          data: await quarantineService.get(workspaceId, emailId, { signal }),
        }),
        { isEmpty: () => false, invalidatedBy: quarantineService.subscribe },
      ),
  };
}
// The read of one held email for F7's panel: its checks, files and text, read once per visit and again after a write or a reset.
