"use client";

import { useEffect } from "react";
import { useStore } from "zustand";

import { openStore } from "@/lib/reads";
import { useScopedStore, useShallowStore } from "@/lib/store";

import { showMoreDevices } from "../store/devices-actions";
import {
  createDevicesListStore,
  createDevicesMembersStore,
  createDevicesMoreStore,
  devicesListKey,
  devicesMembersKey,
} from "../store/devices-store";

export function useDevices(workspaceId: string) {
  const name = devicesListKey(workspaceId);
  const more = useScopedStore(`${name}:more`, createDevicesMoreStore);
  const store = useScopedStore(name, () => createDevicesListStore(workspaceId));
  useEffect(() => {
    openStore(store);
  }, [store]);
  const resource = useShallowStore(store, (state) => state.resource);
  return {
    store,
    resource,
    more: useStore(more),
    retry: () => void store.getState().refresh(),
    showMore: () => void showMoreDevices(store, more, workspaceId),
  };
}

export type DevicesRead = ReturnType<typeof useDevices>;

export function useDevicesMembers(workspaceId: string, enabled: boolean) {
  const store = useScopedStore(devicesMembersKey(workspaceId), () =>
    createDevicesMembersStore(workspaceId),
  );
  useEffect(() => {
    if (enabled) openStore(store);
  }, [enabled, store]);
  const resource = useShallowStore(store, (state) => state.resource);
  return { resource, retry: () => void store.getState().refresh() };
}
// J16's selector hooks: the devices read once per visit with "Show more" and Retry, and the field engineers read when the panel opens.
