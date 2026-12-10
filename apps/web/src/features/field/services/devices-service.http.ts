import { pathsV1WorkspacesWsMembersGetParametersQueryRoleValues } from "@cellscribe/contracts";

import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  deviceCodeSchema,
  deviceMembersSchema,
  devicePageSchema,
} from "../schemas/devices-schema";
import type { DevicesService } from "./devices-service";

const base = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}`;

function broken(what: string): never {
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const devicesService: DevicesService = {
  async list(workspaceId, { cursor, limit }, options) {
    const response = await http.get<unknown>(`${base(workspaceId)}/devices`, {
      params: { limit, cursor: cursor ?? undefined },
      signal: options?.signal,
    });
    const parsed = devicePageSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("devices");
  },
  async members(workspaceId, options) {
    const response = await http.get<unknown>(`${base(workspaceId)}/members`, {
      params: {
        role: pathsV1WorkspacesWsMembersGetParametersQueryRoleValues[0],
      },
      signal: options?.signal,
    });
    const parsed = deviceMembersSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("field engineers");
  },
  async issueCode(workspaceId, ownerId, options) {
    const response = await http.post<unknown>(
      `${base(workspaceId)}/device-codes`,
      { owner_id: ownerId },
      { headers: writeHeaders({ ...options, ifMatch: null }) },
    );
    const parsed = deviceCodeSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("new code");
  },
  async revoke(workspaceId, deviceId, options) {
    const path = `${base(workspaceId)}/devices/${pathSegment(deviceId)}`;
    await http.delete(path, {
      headers: writeHeaders({ ...options, ifMatch: null }),
    });
  },
};
// The live devices service: GET …/devices and …/members, POST …/device-codes with its key, DELETE …/devices/{id}, parsed with Zod.
