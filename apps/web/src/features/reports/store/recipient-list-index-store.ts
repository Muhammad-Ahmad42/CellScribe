import { asAppError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  ListCreate,
  ListRow,
  ListRowPage,
  Withheld,
} from "../schemas/recipient-list-admin-schema";
import { recipientListAdminService as service } from "../services";
import { type MoreStore, REPORTS_PAGE_SIZE } from "./reports-list-store";

export interface ListIndex {
  rows: ListRow[];
  nextCursor: string | null;
  total: number;
  withheld: Withheld[];
}

export type ListIndexStore = ResourceStore<ListIndex>;

export const listIndexKey = (workspaceId: string) =>
  `reports.recipient-lists:${workspaceId}`;

async function readRows(workspaceId: string, wanted: number) {
  const first = await service.list(workspaceId, null);
  let page: ListRowPage = first;
  const rows = [...page.data];
  while (page.next_cursor && page.data.length && rows.length < wanted) {
    page = await service.list(workspaceId, page.next_cursor);
    rows.push(...page.data);
  }
  return {
    rows,
    nextCursor: page.next_cursor,
    total: first.total ?? rows.length,
    withheld: first.withheld_actions ?? [],
  };
}

export function createListIndexStore(
  workspaceId: string,
  more: MoreStore,
): ListIndexStore {
  return createResourceStore<ListIndex>(
    async () => {
      const wanted = Math.max(REPORTS_PAGE_SIZE, more.getState().wanted);
      return { data: await readRows(workspaceId, wanted) };
    },
    { isEmpty: (index) => index.rows.length === 0 },
  );
}

export async function showMoreLists(
  store: ListIndexStore,
  more: MoreStore,
  workspaceId: string,
) {
  const before = store.getState().resource;
  const cursor = before.data?.nextCursor;
  if (!before.data || !cursor || more.getState().status === "loading") return;
  more.setState({ status: "loading", error: null });
  try {
    const page = await service.list(workspaceId, cursor);
    const { resource } = store.getState();
    if (resource.data) {
      const rows = [...resource.data.rows, ...page.data];
      const data = { ...resource.data, rows, nextCursor: page.next_cursor };
      store.setState({ resource: { ...resource, data } });
      more.setState({ wanted: rows.length });
    }
    more.setState({ status: "idle" });
  } catch (failure) {
    more.setState({ status: "error", error: asAppError(failure) });
  }
}

export async function createList(
  store: ListIndexStore,
  workspaceId: string,
  body: ListCreate,
) {
  let created: string | null = null;
  const outcome = await store.getState().write(
    "create",
    async (options) => {
      const detail = await service.create(workspaceId, body, options);
      created = detail.id;
      return null;
    },
    { body, version: null },
  );
  return { outcome, created: created as string | null };
}
// J11's lists (J11 §6): the first pages with the total and the create's withheld reason, "Show more lists", and a new list's create.
