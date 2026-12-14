import { z } from "zod";

import { http } from "@/lib/http/client";

const countSchema = z.object({
  expected: z.number().int(),
  received: z.number().int(),
});

const ackSchema = z.object({
  batch_id: z.string(),
  accepted: z.number().int().nonnegative(),
  duplicates: z.number().int().nonnegative(),
  upload: z.object({
    id: z.string(),
    samples: countSchema,
    results: countSchema,
  }),
});

const visitPageSchema = z.object({
  data: z.array(z.looseObject({ id: z.string() })),
  next_cursor: z.string().nullable(),
  removed: z.array(z.string()).catch([]),
  sync_cursor: z.string().nullable().catch(null),
});

export type BatchAck = z.infer<typeof ackSchema>;
export type VisitPage = z.infer<typeof visitPageSchema>;

export type SessionUpload = {
  id: string;
  visit_id: string;
  plan_id: string | null;
  started_at: string;
  ended_at: string;
  device: { model: string; os: string; app_version: string };
  server: string | null;
  battery: { start_pct: number | null; end_pct: number | null };
  nr_reporting: "full" | "anchor_only";
  points: unknown[];
  expected: { samples: number; results: number };
};

const base = (workspaceId: string) => `/v1/workspaces/${workspaceId}`;
const keyed = (key: string) => ({ headers: { "Idempotency-Key": key } });

export async function createSession(
  workspaceId: string,
  body: SessionUpload,
): Promise<void> {
  await http.post(`${base(workspaceId)}/sessions`, body, keyed(body.id));
}

export async function sendBatch(
  workspaceId: string,
  sessionId: string,
  kind: "samples" | "results",
  batch: { batch_id: string; items: unknown[] },
): Promise<BatchAck> {
  const response = await http.post<unknown>(
    `${base(workspaceId)}/sessions/${sessionId}/${kind}`,
    { batch_id: batch.batch_id, [kind]: batch.items },
    keyed(batch.batch_id),
  );
  return ackSchema.parse(response.data);
}

export async function finishVisit(
  workspaceId: string,
  visitId: string,
  finishedAt: string,
  key: string,
): Promise<void> {
  await http.post(
    `${base(workspaceId)}/visits/${visitId}/finish`,
    { finished_at: finishedAt },
    keyed(key),
  );
}

export async function listAssignedVisits(
  workspaceId: string,
  since: string | null,
  cursor: string | null,
): Promise<VisitPage> {
  const response = await http.get<unknown>(`${base(workspaceId)}/visits`, {
    params: {
      assigned_to: "me",
      since: since ?? undefined,
      cursor: cursor ?? undefined,
    },
  });
  return visitPageSchema.parse(response.data);
}
// The field app's sync calls: a session, its sample and result batches, a visit's finish, and the assigned visits since the cursor.
