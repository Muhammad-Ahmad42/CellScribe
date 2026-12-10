import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  energyPageSchema,
  proposalCreatedSchema,
  proposalExistsSchema,
} from "../schemas/energy-schema";
import type { EnergyService } from "./energy-service";

const CREATED = 201;
const EXISTS = 409;

const base = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}`;

function broken(what: string): never {
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const energyService: EnergyService = {
  async listEnergySavings(workspaceId, query, options) {
    const response = await http.get<unknown>(
      `${base(workspaceId)}/energy-savings`,
      { params: query, signal: options?.signal },
    );
    const parsed = energyPageSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("energy savings");
  },
  async createChangeProposal(workspaceId, body, options) {
    const response = await http.post<unknown>(
      `${base(workspaceId)}/change-proposals`,
      body,
      {
        headers: writeHeaders({ ...options, ifMatch: null }),
        validateStatus: (status) => status === CREATED || status === EXISTS,
      },
    );
    if (response.status === EXISTS) {
      const held = proposalExistsSchema.safeParse(response.data);
      if (!held.success) return broken("existing proposal");
      return { kind: "exists", proposalId: held.data.proposal_id };
    }
    const made = proposalCreatedSchema.safeParse(response.data);
    if (!made.success) return broken("new proposal");
    return { kind: "created", proposalId: made.data.id };
  },
};
// The live energy service: GET …/energy-savings and POST …/change-proposals through lib/http, a 409 read as the existing proposal.
