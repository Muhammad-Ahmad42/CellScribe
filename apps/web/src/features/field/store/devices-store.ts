import { createStore, type StoreApi } from "zustand";

import type { AppError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  Device,
  DeviceMembers,
  DevicePage,
} from "../schemas/devices-schema";
import { devicesService } from "../services";

export const DEVICES_PAGE_SIZE = 50;

export type DeviceList = Omit<DevicePage, "data"> & { rows: Device[] };

export interface DevicesMoreState {
  status: "idle" | "loading" | "error";
  error: AppError | null;
}

export type DevicesListStore = ResourceStore<DeviceList>;
export type DevicesMoreStore = StoreApi<DevicesMoreState>;
export type DevicesMembersStore = ResourceStore<DeviceMembers>;

export const devicesListKey = (workspaceId: string) =>
  `field.devices:${workspaceId}`;

export const devicesMembersKey = (workspaceId: string) =>
  `field.devices.members:${workspaceId}`;

export const createDevicesMoreStore = (): DevicesMoreStore =>
  createStore<DevicesMoreState>()(() => ({ status: "idle", error: null }));

export const listOf = ({ data, ...page }: DevicePage): DeviceList => ({
  ...page,
  rows: data,
});

export function createDevicesListStore(workspaceId: string): DevicesListStore {
  return createResourceStore<DeviceList>(
    async ({ signal }) => {
      const query = { cursor: null, limit: DEVICES_PAGE_SIZE };
      const page = await devicesService.list(workspaceId, query, { signal });
      return { data: listOf(page) };
    },
    {
      isEmpty: (list) => list.rows.length === 0,
      invalidatedBy: devicesService.subscribe,
    },
  );
}

export function createDevicesMembersStore(
  workspaceId: string,
): DevicesMembersStore {
  return createResourceStore<DeviceMembers>(
    async ({ signal }) => ({
      data: await devicesService.members(workspaceId, { signal }),
    }),
    { isEmpty: (list) => list.data.length === 0 },
  );
}
// J16's stores in the workspace's registry: the devices read so far, the state of "Show more", and the field engineers to choose from.
