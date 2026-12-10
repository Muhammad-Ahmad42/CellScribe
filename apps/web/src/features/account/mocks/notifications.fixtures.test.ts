import { describe, expect, it } from "vitest";

import { countSchema } from "@/lib/counts";

import { notificationsFixtures } from "./notifications.fixtures";

describe("notificationsFixtures", () => {
  it("holds the counts C1 §6 names", () => {
    expect(notificationsFixtures.unreadCount.count).toBe(2);
    expect(notificationsFixtures.unreadNone.count).toBe(0);
  });

  it.each(Object.entries(notificationsFixtures))(
    "%s parses",
    (_name, fixture) => {
      expect(countSchema.safeParse(fixture).success).toBe(true);
    },
  );
});
// Tests that every notifications fixture parses with the contract's schema.
