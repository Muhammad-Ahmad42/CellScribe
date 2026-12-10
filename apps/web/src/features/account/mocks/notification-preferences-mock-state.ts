import { appError } from "@/lib/errors";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";
import { problemFixtures } from "@/lib/mock";
import { SOUTH } from "@/lib/session/mocks/mock-directory";

import type {
  NotificationPreferences,
  NotificationPreferencesUpdate,
} from "../schemas/notification-preferences-schema";
import { notificationPreferencesFixtures as fixtures } from "./notification-preferences.fixtures";

const stored = new Map<string, NotificationPreferences>();
const idempotency = createMockIdempotency<NotificationPreferences>();

export function resetMockPreferences() {
  stored.clear();
  idempotency.reset();
}

function fixtureFor(workspaceId: string, variant: string | null) {
  if (workspaceId === SOUTH.id) return fixtures.southRegion;
  if (variant === "preferencesWorkspaceAdmin") return fixtures.workspaceAdmin;
  return fixtures.northRegion;
}

export function mockPreferences(
  workspaceId: string,
  variant: string | null,
): NotificationPreferences {
  const held = stored.get(`${workspaceId}|${variant ?? ""}`);
  const answer = held ?? fixtureFor(workspaceId, variant);
  return structuredClone({ ...answer, workspace_id: workspaceId });
}

const SAVE_FAILURES = {
  preferencesSaveFails: problemFixtures.unavailable,
  preferencesSaveTimeout: problemFixtures.timeout,
  preferencesSaveRateLimited: problemFixtures.rateLimited,
  preferencesSaveForbidden: problemFixtures.forbidden,
} as const;

export function saveFailureFor(variant: string | null) {
  const found = Object.entries(SAVE_FAILURES).find(([key]) => key === variant);
  return found ? structuredClone(found[1]) : null;
}

function refused(pointer: number) {
  return appError("validation", {
    status: 422,
    title: "The request is not valid",
    fields: { [`/preferences/${pointer}`]: ["Not an event you receive."] },
  });
}

function applied(
  current: NotificationPreferences,
  body: NotificationPreferencesUpdate,
): NotificationPreferences {
  const preferences = current.preferences.map((row) => {
    const sent = body.preferences.find(
      (each) => each.event_kind === row.event_kind,
    );
    const email = row.locked || (sent?.channels.email ?? row.channels.email);
    return { ...row, channels: { ...row.channels, email } };
  });
  return { ...current, preferences };
}

export function saveMockPreferences(
  workspaceId: string,
  variant: string | null,
  key: string,
  body: NotificationPreferencesUpdate,
): NotificationPreferences {
  return idempotency.run(key, body, () => {
    const current = mockPreferences(workspaceId, variant);
    const known = current.preferences.map((row) => row.event_kind);
    const stray = body.preferences.findIndex(
      (each) => !known.includes(each.event_kind),
    );
    if (stray >= 0) throw refused(stray);
    const next = applied(current, body);
    stored.set(`${workspaceId}|${variant ?? ""}`, next);
    return structuredClone(next);
  });
}
// Mock only: J2's stored choices per workspace, the fixture until a save, one answer per Idempotency-Key, and the forced save failures.
