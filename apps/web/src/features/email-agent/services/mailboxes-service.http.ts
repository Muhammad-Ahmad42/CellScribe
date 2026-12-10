import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

import { mailboxPageSchema } from "../schemas/mailbox-schema";
import type { MailboxesService } from "./mailboxes-service";

export const mailboxesService: MailboxesService = {
  async listMailboxes(workspaceId, options) {
    const response = await http.get<unknown>(
      `/v1/workspaces/${pathSegment(workspaceId)}/mailboxes`,
      { signal: options?.signal },
    );
    const result = mailboxPageSchema.safeParse(response.data);
    if (result.success) return result.data;
    throw appError("defect", {
      title: "The mailboxes answer broke the contract.",
    });
  },
};
// The live mailboxes service: GET …/mailboxes through lib/http, the answer parsed with Zod.
