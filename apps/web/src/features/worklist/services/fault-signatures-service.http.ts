import { http, pathSegment } from "@/lib/http";

import type {
  SignatureIssuePage,
  SignaturePage,
} from "../lib/fault-signature-types";
import {
  signatureIssuePageSchema,
  signaturePageSchema,
} from "../schemas/fault-signature-schema";
import type { FaultSignaturesService } from "./fault-signatures-service";
import { parsed, queryOf, workspacePath } from "./http-parse";

export const faultSignaturesService: FaultSignaturesService = {
  async listSignatures(workspaceId, query) {
    const response = await http.get<unknown>(
      workspacePath(workspaceId, "/fault-signatures"),
      {
        params: queryOf({
          family: query.family,
          sort: query.sort,
          limit: query.limit,
          cursor: query.cursor,
        }),
      },
    );
    return parsed<SignaturePage>(
      signaturePageSchema,
      response.data,
      "fault signatures",
    );
  },
  async listIssues(workspaceId, signatureId, query) {
    const path = workspacePath(
      workspaceId,
      `/fault-signatures/${pathSegment(signatureId)}/issues`,
    );
    const response = await http.get<unknown>(path, {
      params: queryOf({ limit: query.limit, cursor: query.cursor }),
    });
    return parsed<SignatureIssuePage>(
      signatureIssuePageSchema,
      response.data,
      "signature issues",
    );
  },
};
// The live fault signatures service: GET /fault-signatures and its /issues sub-path through lib/http, parsed with Zod.
