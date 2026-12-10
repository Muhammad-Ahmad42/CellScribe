import { afterEach, describe, expect, it } from "vitest";

import { notificationListFixtures } from "@/features/account/mocks/notification-list.fixtures";
import { notificationListService } from "@/features/account/services";
import { NOTIFICATIONS_PAGE_SIZE } from "@/features/account/services/notification-list-service";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { sessionService } from "@/lib/session/services";

import {
  NOTIFICATION_LISTS,
  SESSION_SHAPES,
  variantsOf,
} from "./variant-catalog";

afterEach(() => setMockControls(DEFAULT_CONTROLS));

const choose = (source: string, variant?: string) =>
  setMockControls({ variants: variant ? { [source]: variant } : {} });

async function workspacesWith(variant?: string) {
  choose("session", variant);
  return (await sessionService.getMe()).me.workspaces.length;
}

type Item = { id: string; subject_state: string; read_at: string | null };
const shapeOf = (items: readonly Item[]) =>
  items
    .slice(0, NOTIFICATIONS_PAGE_SIZE)
    .map(({ id, subject_state, read_at }) => [
      id,
      subject_state,
      read_at === null,
    ]);

async function listWith(variant?: string) {
  choose("account", variant);
  return shapeOf((await notificationListService.list("ws", null)).data);
}

describe("the toolbar's overlay variants (O1, O3)", () => {
  it("offers each session shape, and the session mock answers to it", async () => {
    expect(variantsOf("session")).toEqual(
      expect.arrayContaining(["atLimit", ...SESSION_SHAPES]),
    );
    const two = await workspacesWith();
    expect(await workspacesWith("oneWorkspace")).toBe(1);
    expect(await workspacesWith("manyWorkspaces")).toBeGreaterThan(two);
    expect(await workspacesWith("noMembership")).toBe(0);
  });

  it("offers each notification list, and the O3 mock answers with its fixture", async () => {
    expect(variantsOf("account")).toEqual(
      expect.arrayContaining(["none", ...NOTIFICATION_LISTS]),
    );
    const board = await listWith();
    for (const variant of NOTIFICATION_LISTS) {
      const shown = await listWith(variant);
      expect(shown, variant).toEqual(
        shapeOf(notificationListFixtures[variant]),
      );
      expect(shown, variant).not.toEqual(board);
    }
  });

  it("answers none with every item read", async () => {
    const shown = await listWith("none");
    expect(shown.every(([, , unread]) => !unread)).toBe(true);
  });
});
// Tests that every session shape and notification list the toolbar offers is a variant its mock service honours.
