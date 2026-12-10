import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

import type { Fact, FactRowPage } from "../lib/worklist-types";
import {
  factRowPageSchema,
  factSchema,
  goneSchema,
} from "../schemas/fact-schema";
import { parsed, queryOf, workspacePath } from "./http-parse";
import type { FactsService } from "./facts-service";

const GONE = 410;
const ROWS = 25;

const pathOf = (workspaceId: string, factId: string) =>
  workspacePath(workspaceId, `/facts/${pathSegment(factId)}`);

const keepGone = (status: number) =>
  (status >= 200 && status < 300) || status === GONE;

function goneError(data: unknown) {
  const removed = goneSchema.safeParse(data);
  return appError("not_found", {
    status: GONE,
    type: "/problems/fact-removed",
    detail: removed.success ? removed.data.removed_at : null,
  });
}

export const factsService: FactsService = {
  async getFact(workspaceId, factId) {
    const response = await http.get<unknown>(pathOf(workspaceId, factId), {
      validateStatus: keepGone,
    });
    if (response.status === GONE) throw goneError(response.data);
    return parsed<Fact>(factSchema, response.data, "fact");
  },
  async listRows(workspaceId, factId, cursor) {
    const response = await http.get<unknown>(
      `${pathOf(workspaceId, factId)}/rows`,
      { params: queryOf({ limit: ROWS, cursor }), validateStatus: keepGone },
    );
    if (response.status === GONE) throw goneError(response.data);
    return parsed<FactRowPage>(factRowPageSchema, response.data, "fact rows");
  },
};
// The live facts service: GET /facts/{id} and /facts/{id}/rows through lib/http; a 410 becomes a 410 error holding when it was removed.
