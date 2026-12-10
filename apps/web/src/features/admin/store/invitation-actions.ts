import { asAppError } from "@/lib/errors";

import { INVITATIONS_PAGE_SIZE } from "../lib/list-sizes";
import { invitationsService } from "../services";
import type { InvitationListStore, MoreStore } from "./invitations-store";

export async function showMore(
  store: InvitationListStore,
  more: MoreStore,
  workspaceId: string,
): Promise<number> {
  const before = store.getState().resource;
  const cursor = before.data?.nextCursor;
  if (!before.data || !cursor || more.getState().status === "loading") return 0;
  more.setState({ status: "loading", error: null });
  try {
    const page = await invitationsService.list(workspaceId, {
      limit: INVITATIONS_PAGE_SIZE,
      cursor,
    });
    const { resource } = store.getState();
    const same = resource.loadedAt === before.loadedAt && !resource.refreshing;
    if (resource.data && same) {
      const items = [...resource.data.items, ...page.data];
      const data = { ...resource.data, items, nextCursor: page.next_cursor };
      store.setState({ resource: { ...resource, data } });
      more.setState({ wanted: items.length, status: "idle" });
      return page.data.length;
    }
    const held = before.data.items.length;
    more.setState({ wanted: held + page.data.length, status: "idle" });
    await store.getState().refresh();
    const now = store.getState().resource.data?.items.length ?? held;
    return Math.max(0, now - held);
  } catch (failure) {
    more.setState({ status: "error", error: asAppError(failure) });
    return 0;
  }
}

export async function reloadFirst(
  store: InvitationListStore,
  more: MoreStore,
): Promise<void> {
  more.setState({ wanted: INVITATIONS_PAGE_SIZE, status: "idle", error: null });
  await store.getState().refresh();
}
// B6's actions on its list store: join the next page, or read the first page anew after a send so the new rows come first.
