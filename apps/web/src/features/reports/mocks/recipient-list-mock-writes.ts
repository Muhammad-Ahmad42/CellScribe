import { now } from "@/lib/clock";
import { appError } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";

import type {
  ListChange,
  ListChangeCreate,
  ListCreate,
  ListDecision,
  ListDetail,
} from "../schemas/recipient-list-admin-schema";
import { YOU } from "./recipient-list-admin.fixtures";
import { changeOf } from "./recipient-list-change.fixtures";
import { readChange, readList } from "./recipient-list-mock-reads";
import {
  isYou,
  listVariant,
  mockLists,
  notFound,
  pendingOf,
} from "./recipient-list-mock-state";

const kept = createMockIdempotency<unknown>();
const stamp = () => new Date(now()).toISOString();

const conflict = (type: string, title: string, fields = {}) =>
  appError("conflict", { status: 409, type, title, fields });

const decided = () =>
  conflict("/problems/approval-already-decided", "Already decided");

function sendRefusal() {
  const variant = listVariant();
  if (variant === "recipientListSendFails") return problemFixtures.unavailable;
  if (variant === "recipientListSendTimeout") return problemFixtures.timeout;
  return null;
}

function nameTaken(name: string, except: string | null, field: string) {
  const taken = [...mockLists().lists.values()].some(
    (each) =>
      each.id !== except &&
      each.name.toLocaleLowerCase() === name.trim().toLocaleLowerCase(),
  );
  if (taken)
    throw conflict("/problems/list-name-taken", "Name taken", {
      [field]: ["A list with that name already exists."],
    });
}

function openChange(
  listId: string,
  listName: string,
  body: ListChangeCreate,
  rename: ListChange["rename"],
) {
  const id = crypto.randomUUID();
  const opened = changeOf({
    id,
    list_id: listId,
    list_name: listName,
    adds: body.adds,
    removes: body.removes,
    proposed_by: YOU,
    requested_at: stamp(),
  });
  const approval = { ...opened.approval, id: crypto.randomUUID() };
  const change: ListChange = { ...opened, rename, approval };
  mockLists().changes.set(id, change);
  return change;
}

export function mockCreate(body: ListCreate, key: string): ListDetail {
  const refusal = sendRefusal();
  if (refusal) throw structuredClone(refusal);
  return kept.run(key, body, () => {
    nameTaken(body.name, null, "name");
    const id = crypto.randomUUID();
    const state = mockLists();
    state.lists.set(id, {
      id,
      name: body.name.trim(),
      audience: body.audience,
      status: "waiting_for_approval",
      member_count: 0,
      used_by: [],
      change: null,
      last_change: null,
      version: 1,
      allowed_actions: [],
      withheld_actions: [],
    });
    state.members.set(id, []);
    openChange(
      id,
      body.name.trim(),
      { rename: null, adds: body.members, removes: [] },
      null,
    );
    return readList(id);
  }) as ListDetail;
}

export function mockPropose(
  listId: string,
  body: ListChangeCreate,
  key: string,
  ifMatch: string | null,
): ListChange {
  const variant = listVariant();
  const refusal = sendRefusal();
  if (refusal) throw structuredClone(refusal);
  const list = mockLists().lists.get(listId);
  if (!list) throw notFound("List not found");
  if (
    variant === "recipientListChanged" ||
    (ifMatch !== null && ifMatch !== `"${list.version}"`)
  ) {
    throw appError("conflict", { status: 412, title: "The list changed" });
  }
  if (
    variant === "recipientListChangeWaiting" ||
    pendingOf(mockLists(), listId)
  ) {
    throw conflict("/problems/list-change-waiting", "A change already waits");
  }
  return kept.run(key, body, () => {
    if (body.rename) nameTaken(body.rename, listId, "rename");
    list.status = "waiting_for_approval";
    const rename = body.rename ? { from: list.name, to: body.rename } : null;
    return readChange(openChange(listId, list.name, body, rename).id);
  }) as ListChange;
}

function apply(change: ListChange) {
  const state = mockLists();
  const list = state.lists.get(change.list_id);
  if (!list) return;
  const members = (state.members.get(list.id) ?? []).filter(
    (each) => !change.removes.includes(each.address),
  );
  const added = change.adds.map((each) => ({
    ...each,
    added_at: stamp(),
    opted_out: false,
  }));
  state.members.set(list.id, [...members, ...added]);
  if (change.rename) list.name = change.rename.to;
  list.version += 1;
  list.status = "approved";
  list.last_change = {
    applied_at: stamp(),
    proposed_by: change.proposed_by,
    approved_by: YOU,
  };
}

export function mockDecide(approvalId: string, body: ListDecision): void {
  const variant = listVariant();
  if (variant === "recipientListDecisionFails")
    throw structuredClone(problemFixtures.timeout);
  const change = [...mockLists().changes.values()].find(
    (each) => each.approval.id === approvalId,
  );
  if (!change) throw notFound("Change not found");
  if (variant === "recipientListAlreadyDecided" || change.state !== "pending")
    throw decided();
  if (isYou(change.proposed_by.id))
    throw structuredClone(problemFixtures.forbidden);
  const approved = body.decision === "approved";
  change.state = approved ? "applied" : "rejected";
  change.closed_at = stamp();
  change.approval = {
    ...change.approval,
    status: "decided",
    decided_by: YOU,
    decided_at: stamp(),
    reason_label: approved ? null : "The address is wrong",
  };
  const list = mockLists().lists.get(change.list_id);
  if (approved) apply(change);
  else if (list) list.status = "approved";
}

export function mockWithdraw(changeId: string): ListChange {
  const change = mockLists().changes.get(changeId);
  if (!change) throw notFound("Change not found");
  if (change.state !== "pending") throw decided();
  change.state = "withdrawn";
  change.closed_at = stamp();
  change.approval = { ...change.approval, status: "expired" };
  const list = mockLists().lists.get(change.list_id);
  if (list) list.status = "approved";
  return readChange(changeId);
}

export const resetMockListWrites = () => kept.reset();
// Mock only: J11's writes on the in-memory lists, with the 409s, the 412, the author's 403 and the variants' refusals.
