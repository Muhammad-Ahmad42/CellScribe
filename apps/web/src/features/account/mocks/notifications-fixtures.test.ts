import { describe, expect, it } from "vitest";

import { countSchema } from "@/lib/counts";

import { notificationPageSchema } from "../schemas/notification-schema";
import {
  notificationListFixtures,
  readAllAccepted,
} from "./notification-list.fixtures";

const unread = (name: keyof typeof notificationListFixtures) =>
  notificationListFixtures[name].filter((item) => item.read_at === null).length;

describe("O3 · notification list fixtures", () => {
  it.each(Object.entries(notificationListFixtures))(
    "O3 fixture %s parses with the contract's schema",
    (_name, items) => {
      const parsed = notificationPageSchema.safeParse({
        data: items,
        next_cursor: null,
      });
      expect(parsed.success).toBe(true);
    },
  );

  it("O3 holds the board's four items, unread first, as C1's count of 2", () => {
    const kinds = notificationListFixtures.board.map((item) => item.kind);
    expect(kinds).toEqual([
      "approval_requested",
      "quarantine_held",
      "report_sent",
      "analysis_finished",
    ]);
    expect(unread("board")).toBe(2);
    expect(unread("allRead")).toBe(0);
  });

  it("O3 gives a workspace admin eight unread and a long list of 45", () => {
    expect(unread("workspaceAdmin")).toBe(8);
    expect(notificationListFixtures.long).toHaveLength(45);
    expect(notificationListFixtures.serviceAlerts.map((i) => i.kind)).toContain(
      "service_alert",
    );
  });

  it("O3 accepts mark all read with a count", () => {
    expect(countSchema.safeParse(readAllAccepted).success).toBe(true);
  });

  it("O3 refuses a fixture that breaks the contract", () => {
    const broken = { ...notificationListFixtures.board[0], kind: "unknown" };
    expect(
      notificationPageSchema.safeParse({ data: [broken], next_cursor: null })
        .success,
    ).toBe(false);
  });
});
// Tests that every O3 list fixture parses with the contract's schema, and the board's, admin's and long lists' shapes.
