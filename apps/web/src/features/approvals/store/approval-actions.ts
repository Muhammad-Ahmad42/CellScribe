import { asAppError } from "@/lib/errors";
import { heldSend } from "@/lib/external-sends";
import type { WriteOutcome } from "@/lib/store";

import type {
  Approval,
  ApprovalDecision,
  ApprovalPage,
} from "../schemas/approval-schema";
import { approvalsService } from "../services";
import type {
  ApprovalList,
  ApprovalListStore,
  ListKey,
  MoreStore,
} from "./approvals-store";

function join(
  store: ApprovalListStore,
  more: MoreStore,
  page: ApprovalPage,
): void {
  const { resource } = store.getState();
  if (!resource.data) return;
  const items = [...resource.data.items, ...page.data];
  const data = { ...resource.data, items, nextCursor: page.next_cursor };
  store.setState({ resource: { ...resource, data } });
  more.setState({ wanted: items.length });
}

export async function showMore(
  store: ApprovalListStore,
  more: MoreStore,
  workspaceId: string,
  key: ListKey,
) {
  const before = store.getState().resource;
  const cursor = before.data?.nextCursor;
  if (!before.data || !cursor || more.getState().status === "loading") return;
  more.setState({ status: "loading", error: null });
  try {
    const page = await approvalsService.list(workspaceId, { ...key, cursor });
    if (store.getState().resource.loadedAt === before.loadedAt) {
      join(store, more, page);
    } else {
      more.setState({ wanted: before.data.items.length + key.limit });
      await store.getState().refresh();
    }
    more.setState({ status: "idle" });
  } catch (failure) {
    more.setState({ status: "error", error: asAppError(failure) });
  }
}

export const itemIn = (store: ApprovalListStore, id: string) =>
  store.getState().resource.data?.items.find((each) => each.id === id) ?? null;

export function decide(
  store: ApprovalListStore,
  workspaceId: string,
  item: Approval,
  body: ApprovalDecision,
): Promise<WriteOutcome<ApprovalList>> {
  const held = heldSend(item.subject_type, body.decision);
  if (held) return Promise.resolve({ ok: false, error: held });
  const request = { version: null, body: { approvalId: item.id, ...body } };
  return store.getState().write(
    `decide:${item.id}`,
    async (options) => {
      await approvalsService.decide(workspaceId, item.id, body, options);
      const list = store.getState().resource.data;
      if (!list) return null;
      const items = list.items.filter(({ id }) => id !== item.id);
      return { data: { ...list, items } };
    },
    request,
  );
}
// E7's actions on its list stores: join the next page, or read anew when it changed; one decision keyed by its body, or refused while held.
