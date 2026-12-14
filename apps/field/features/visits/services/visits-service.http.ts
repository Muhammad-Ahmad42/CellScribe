import { z } from "zod";

import { http } from "@/lib/http/client";

import { visitSchema, type Visit } from "../schemas/visit";

const visitPageSchema = z.object({
  data: z.array(visitSchema),
  next_cursor: z.string().nullable(),
});

export type VisitPage = { visits: Visit[]; nextCursor: string | null };

export async function listVisits(
  workspaceId: string,
  since: string | null,
): Promise<VisitPage> {
  const response = await http.get<unknown>(
    `/v1/workspaces/${workspaceId}/visits`,
    {
      params: { assigned_to: "me", since: since ?? undefined },
    },
  );
  const page = visitPageSchema.parse(response.data);
  return { visits: page.data, nextCursor: page.next_cursor };
}

export async function sendFinish(
  workspaceId: string,
  visitId: string,
  finishedAt: string,
  idempotencyKey: string,
): Promise<void> {
  await http.post(
    `/v1/workspaces/${workspaceId}/visits/${visitId}/finish`,
    { finished_at: finishedAt },
    { headers: { "Idempotency-Key": idempotencyKey } },
  );
}
// The visits read (listVisits) and the proposed finish write against the API, for the sync engine of 7.3; nothing calls them yet.
