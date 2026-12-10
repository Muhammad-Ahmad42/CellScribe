import type { ReadSource } from "@/lib/reads";
import { createResourceStore } from "@/lib/store";

import type { MailboxPage } from "../schemas/mailbox-schema";
import { mailboxesService } from "../services";
import type { MailboxesService } from "../services/mailboxes-service";

export function mailboxesSource(
  workspaceId: string,
  service: MailboxesService = mailboxesService,
): ReadSource<MailboxPage> {
  return {
    key: `emailAgent.mailboxes:${workspaceId}`,
    events: ["reset"],
    create: () =>
      createResourceStore<MailboxPage>(
        async ({ signal }) => ({
          data: await service.listMailboxes(workspaceId, { signal }),
        }),
        {
          isEmpty: (page) => page.data.length === 0,
          invalidatedBy: service.subscribe,
        },
      ),
  };
}
// The store of a workspace's mailboxes (F1 §6): read once per visit, refreshed on reset.
