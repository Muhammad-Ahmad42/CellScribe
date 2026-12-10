import { asAppError, type AppError } from "@/lib/errors";

import type { Device } from "../schemas/devices-schema";
import { devicesService } from "../services";
import {
  DEVICES_PAGE_SIZE,
  type DevicesListStore,
  type DevicesMoreStore,
} from "./devices-store";

export type IssuedCode = {
  code: string | null;
  owner: string;
  expiresAt: string;
};

export type DevicesOutcome<T> =
  { ok: true; value: T } | { ok: false; error: AppError };

export async function showMoreDevices(
  store: DevicesListStore,
  more: DevicesMoreStore,
  workspaceId: string,
) {
  const before = store.getState().resource;
  const cursor = before.data?.next_cursor;
  if (!before.data || !cursor || more.getState().status === "loading") return;
  more.setState({ status: "loading", error: null });
  try {
    const query = { cursor, limit: DEVICES_PAGE_SIZE };
    const page = await devicesService.list(workspaceId, query);
    const { resource } = store.getState();
    if (!resource.data) return;
    const rows = [...resource.data.rows, ...page.data];
    const data = { ...resource.data, rows, next_cursor: page.next_cursor };
    store.setState({ resource: { ...resource, data } });
    more.setState({ status: "idle" });
  } catch (failure) {
    more.setState({ status: "error", error: asAppError(failure) });
  }
}

export async function issueDeviceCode(
  store: DevicesListStore,
  workspaceId: string,
  ownerId: string,
): Promise<DevicesOutcome<IssuedCode>> {
  const held: { answer?: IssuedCode } = {};
  const outcome = await store.getState().write(
    `issue ${ownerId}`,
    async (options) => {
      const issued = await devicesService.issueCode(
        workspaceId,
        ownerId,
        options,
      );
      held.answer = {
        code: issued.code,
        owner: issued.owner.name,
        expiresAt: issued.expires_at,
      };
      return null;
    },
    { version: null, body: { owner_id: ownerId } },
  );
  if (!outcome.ok) return outcome;
  return held.answer
    ? { ok: true, value: held.answer }
    : { ok: false, error: asAppError(null) };
}

export async function revokeDevice(
  store: DevicesListStore,
  workspaceId: string,
  device: Device,
): Promise<DevicesOutcome<null>> {
  const outcome = await store.getState().write(
    `revoke ${device.id}`,
    async (options) => {
      await devicesService.revoke(workspaceId, device.id, options);
      return null;
    },
    { version: null, body: { id: device.id } },
  );
  return outcome.ok ? { ok: true, value: null } : outcome;
}
// J16's actions on its list store: "Show more", a keyed code request whose code never enters a store, and a keyed revoke.
