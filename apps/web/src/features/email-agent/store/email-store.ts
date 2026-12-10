import type { ReadSource } from "@/lib/reads";
import { createResourceStore } from "@/lib/store";

import type { Email } from "../schemas/email-schema";
import { emailsService } from "../services";

export function emailSource(
  workspaceId: string,
  emailId: string,
): ReadSource<Email> {
  return {
    key: `emailAgent.email:${workspaceId}:${emailId}`,
    events: ["reply.updated", "reset"],
    create: () =>
      createResourceStore<Email>(
        async ({ signal }) => ({
          data: await emailsService.getEmail(workspaceId, emailId, { signal }),
        }),
        { isEmpty: () => false, invalidatedBy: emailsService.subscribe },
      ),
  };
}
// F3's email read (F3 §6): one email with its files and gate checks, read once per visit and again on a reply event or a reset.
