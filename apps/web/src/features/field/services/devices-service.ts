import type { WriteOptions } from "@/lib/store";

import type {
  DeviceCodeIssued,
  DeviceMembers,
  DevicePage,
} from "../schemas/devices-schema";

export interface DevicesQuery {
  cursor: string | null;
  limit: number;
}

export interface DevicesService {
  list(
    workspaceId: string,
    query: DevicesQuery,
    options?: { signal?: AbortSignal },
  ): Promise<DevicePage>;
  members(
    workspaceId: string,
    options?: { signal?: AbortSignal },
  ): Promise<DeviceMembers>;
  issueCode(
    workspaceId: string,
    ownerId: string,
    options: WriteOptions,
  ): Promise<DeviceCodeIssued>;
  revoke(
    workspaceId: string,
    deviceId: string,
    options: WriteOptions,
  ): Promise<void>;
  subscribe?(listener: () => void): () => void;
}
// The devices service (J16 §6, §7): a page of enrolled phones, the field engineers, one-time codes and revoking a phone.
