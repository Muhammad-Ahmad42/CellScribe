import { http, pathSegment } from "@/lib/http";

import type { ChangeDetail } from "../lib/verification-types";
import { changeDetailSchema } from "../schemas/change-detail-schema";
import type { ChangeDetailService } from "./change-detail-service";
import { changesPath, parsedAnswer } from "./verification-request.http";

export const changeDetailService: ChangeDetailService = {
  async getChange(workspaceId, changeId) {
    const path = changesPath(workspaceId, `/changes/${pathSegment(changeId)}`);
    const response = await http.get<unknown>(path);
    return parsedAnswer<ChangeDetail>(
      changeDetailSchema,
      response.data,
      "change",
    );
  },
};
// The live change read (D10 §6): GET /changes/{changeId} through lib/http, parsed with Zod.
