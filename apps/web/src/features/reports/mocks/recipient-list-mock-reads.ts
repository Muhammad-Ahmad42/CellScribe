import type {
  ListChange,
  ListDetail,
  ListMemberPage,
  ListRowPage,
} from "../schemas/recipient-list-admin-schema";
import {
  capabilities,
  isYou,
  mockLists,
  notFound,
  pendingOf,
  withheld,
} from "./recipient-list-mock-state";

const PAGE = 50;
const MANAGE = "recipient_lists.manage";
const DECIDE = "approvals.decide.recipient_list_change";

const NO_MANAGE = "Changing recipient lists needs the Workspace admin role.";
const AUTHOR =
  "You proposed this change, so another workspace admin approves it.";
const WAITING = "A change to this list is waiting for approval.";
const NO_DECIDE = "Deciding a list change needs the Workspace admin role.";

export function shapeChange(change: ListChange): ListChange {
  if (change.state !== "pending") {
    return { ...change, allowed_actions: [], withheld_actions: [] };
  }
  if (isYou(change.proposed_by.id)) {
    return {
      ...change,
      allowed_actions: ["withdraw"],
      withheld_actions: [
        withheld("approve", "author_cannot_approve", AUTHOR),
        withheld("reject", "author_cannot_approve", AUTHOR),
      ],
    };
  }
  if (capabilities().includes(DECIDE)) {
    return {
      ...change,
      allowed_actions: ["approve", "reject"],
      withheld_actions: [],
    };
  }
  return {
    ...change,
    allowed_actions: [],
    withheld_actions: [
      withheld("approve", "missing_capability", NO_DECIDE),
      withheld("reject", "missing_capability", NO_DECIDE),
    ],
  };
}

function shapeList(list: ListDetail): ListDetail {
  const state = mockLists();
  const pending = pendingOf(state, list.id);
  const manage = capabilities().includes(MANAGE);
  const editWithheld = !manage
    ? [withheld("edit", "missing_capability", NO_MANAGE)]
    : pending
      ? [withheld("edit", "change_waiting", WAITING)]
      : [];
  return {
    ...structuredClone(list),
    member_count: state.members.get(list.id)?.length ?? 0,
    change: pending ? shapeChange(pending) : null,
    allowed_actions: editWithheld.length ? [] : ["edit"],
    withheld_actions: editWithheld,
  };
}

const waitsForYou = (list: ListDetail) =>
  list.change?.allowed_actions.includes("approve") ? 0 : 1;

export function readPage(cursor: string | null): ListRowPage {
  const shaped = [...mockLists().lists.values()]
    .map(shapeList)
    .sort(
      (a, b) => waitsForYou(a) - waitsForYou(b) || a.name.localeCompare(b.name),
    );
  const start = cursor ? Number(cursor) : 0;
  const slice = shaped.slice(start, start + PAGE);
  const next = start + PAGE < shaped.length ? String(start + PAGE) : null;
  const manage = capabilities().includes(MANAGE);
  return {
    data: slice.map(({ change, ...row }) => ({
      ...row,
      pending_change: change
        ? {
            id: change.id,
            approval_id: change.approval.id,
            proposed_by: change.proposed_by,
            requested_at: change.requested_at,
            allowed_actions: change.allowed_actions,
          }
        : null,
    })),
    next_cursor: next,
    total: shaped.length,
    withheld_actions: manage
      ? []
      : [withheld("create", "missing_capability", NO_MANAGE)],
  };
}

export function readList(listId: string): ListDetail {
  const list = mockLists().lists.get(listId);
  if (!list) throw notFound("List not found");
  return shapeList(list);
}

export function readMembers(
  listId: string,
  cursor: string | null,
): ListMemberPage {
  const members = mockLists().members.get(listId) ?? [];
  const start = cursor ? Number(cursor) : 0;
  const next = start + PAGE < members.length ? String(start + PAGE) : null;
  return {
    data: structuredClone(members.slice(start, start + PAGE)),
    next_cursor: next,
  };
}

export function readChange(changeId: string): ListChange {
  const change = mockLists().changes.get(changeId);
  if (!change) throw notFound("Change not found");
  return shapeChange(structuredClone(change));
}
// Mock only: J11's reads, each list and change given the actions the signed-in role and author may take, as the API would.
