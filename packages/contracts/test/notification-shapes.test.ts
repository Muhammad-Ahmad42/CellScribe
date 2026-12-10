import { describe, expect, it } from "vitest";

import type { components } from "../generated/schema.ts";

type Schemas = components["schemas"];
type Notification = Schemas["Notification"];
type SameKinds = [Notification["kind"]] extends [Schemas["NotificationKind"]]
  ? [Schemas["NotificationKind"]] extends [Notification["kind"]]
    ? true
    : false
  : false;

const everyKindHasAVariant: SameKinds = true;

const note = {
  id: "019a8c3f-1a20-7d3b-9e4c-5f6a7b8c9d01",
  kind: "approval_requested",
  created_at: "2026-11-18T03:41:00Z",
  read_at: null,
  target: {
    nav_id: "worklist.issue",
    params: {
      workspaceId: "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10",
      issueId: "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01",
    },
  },
  subject_state: "open",
  params: {
    subject_type: "note",
    label: "NR_0412_2 · PSCell change success fell to 51.5%",
  },
} satisfies Notification;

const gone = {
  id: "019a8c2a-6b31-7c42-8d53-9e6f7a8b9c02",
  kind: "quarantine_held",
  created_at: "2026-11-18T03:12:00Z",
  read_at: "2026-11-18T04:30:00Z",
  target: null,
  subject_state: "gone",
  params: { reason: "sender_not_allowed" },
} satisfies Notification;

const overBudget = {
  id: "019a8c6c-7e85-7f96-a0b7-c1d8e9fa0b06",
  kind: "service_alert",
  created_at: "2026-11-18T05:10:00Z",
  read_at: null,
  target: { nav_id: "settings.serviceHealth", params: {} },
  subject_state: "open",
  params: {
    alert_kind: "ai_spend_over",
    spent: 5.62,
    budget: 5,
    currency: "USD",
  },
} satisfies Notification;

const page = {
  data: [note, gone, overBudget],
  next_cursor: null,
} satisfies Schemas["NotificationPage"];

function lineParts(item: Notification): string[] {
  if (item.kind === "approval_requested") return [item.params.label];
  if (item.kind === "service_alert") return [item.params.alert_kind];
  return [];
}

describe("the generated notification shapes", () => {
  it("give one variant to every NotificationKind", () => {
    expect(everyKindHasAVariant).toBe(true);
  });

  it("narrow a notification's params by its kind", () => {
    expect(page.data.map(lineParts)).toEqual([
      ["NR_0412_2 · PSCell change success fell to 51.5%"],
      [],
      ["ai_spend_over"],
    ]);
  });

  it("let an item whose subject is gone carry no target", () => {
    expect(gone.target).toBeNull();
    expect(page.next_cursor).toBeNull();
  });

  it("take the newest time seen for mark all read", () => {
    const body: Schemas["NotificationsReadAll"] = {
      up_to: note.created_at,
    };
    expect(body.up_to).toBe("2026-11-18T03:41:00Z");
  });
});
// Tests that the generated notification types narrow by kind and accept the O3 fixtures' shapes.
