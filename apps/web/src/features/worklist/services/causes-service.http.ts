import { http } from "@/lib/http";

import type { CauseFamilyPage } from "../lib/worklist-types";
import { causeFamilyPageSchema } from "../schemas/cause-list-schema";
import type { CausesService } from "./causes-service";
import { parsed, workspacePath } from "./http-parse";

const LIMIT = 200;

export const causesService: CausesService = {
  async listCauses(workspaceId) {
    const response = await http.get<unknown>(
      workspacePath(workspaceId, "/causes"),
      { params: { limit: LIMIT } },
    );
    return parsed<CauseFamilyPage>(
      causeFamilyPageSchema,
      response.data,
      "causes",
    );
  },
};
// The live causes service: GET /causes through lib/http, parsed with Zod; one page holds the list.
