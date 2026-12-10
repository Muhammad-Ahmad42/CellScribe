import { appError } from "@/lib/errors";
import { displayName } from "@/lib/format";
import { http, pathSegment, versionOf, writeHeaders } from "@/lib/http";

import { countCsvRows } from "../lib/csv-rows";
import { replySchema } from "../schemas/reply-schema";
import { sentReplyPageSchema } from "../schemas/sent-reply-schema";
import type { RepliesService, SentFilters } from "./replies-service";

const workspace = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}`;

const UNSAFE = /[\u0000-\u001f\u007f\\/]/g;
const FALLBACK_NAME = "sent-replies.csv";

function fileName(disposition: unknown): string {
  if (typeof disposition !== "string") return FALLBACK_NAME;
  const sent = /filename="?([^";]+)"?/i.exec(disposition)?.[1] ?? "";
  const name = displayName(sent).replace(UNSAFE, "").trim();
  return name.toLowerCase().endsWith(".csv") ? name : FALLBACK_NAME;
}

const queryOf = (filters: SentFilters) => ({
  ...filters,
  kind: filters.kind?.length ? filters.kind.join(",") : undefined,
});

function parsed(data: unknown) {
  const result = replySchema.safeParse(data);
  if (result.success) return result.data;
  throw appError("defect", { title: "The reply answer broke the contract." });
}

export const repliesService: RepliesService = {
  async listReplies(workspaceId, filters, options) {
    const response = await http.get<unknown>(
      `${workspace(workspaceId)}/replies`,
      {
        params: { state: "sent", ...queryOf(filters) },
        signal: options?.signal,
      },
    );
    const result = sentReplyPageSchema.safeParse(response.data);
    if (result.success) return result.data;
    throw appError("defect", {
      title: "The sent replies answer broke the contract.",
    });
  },
  async exportReplies(workspaceId, filters, options) {
    const response = await http.get<Blob>(
      `${workspace(workspaceId)}/replies/export`,
      {
        params: queryOf(filters),
        responseType: "blob",
        signal: options?.signal,
      },
    );
    const disposition: unknown = response.headers["content-disposition"];
    const blob = response.data;
    const type: unknown = response.headers["content-type"] ?? blob.type;
    if (typeof type !== "string" || !/^text\/csv\b/i.test(type)) {
      throw appError("defect", {
        title: "The export answer was not a CSV file.",
      });
    }
    return {
      name: fileName(disposition),
      blob,
      rows: countCsvRows(await blob.text()),
    };
  },
  async getReply(workspaceId, replyId) {
    const response = await http.get<unknown>(
      `${workspace(workspaceId)}/replies/${pathSegment(replyId)}`,
    );
    return { reply: parsed(response.data), version: versionOf(response) };
  },
  async updateReply(workspaceId, replyId, body, options) {
    const response = await http.patch<unknown>(
      `${workspace(workspaceId)}/replies/${pathSegment(replyId)}`,
      { body },
      { headers: writeHeaders(options) },
    );
    return { reply: parsed(response.data), version: versionOf(response) };
  },
  async decide(workspaceId, approvalId, body, options) {
    await http.post<unknown>(
      `${workspace(workspaceId)}/approvals/${pathSegment(approvalId)}/decision`,
      body,
      { headers: writeHeaders({ ...options, ifMatch: null }) },
    );
  },
};
// The live replies service: GET …/replies and …/replies/export, GET and PATCH …/replies/{id} with If-Match, and the decision.
