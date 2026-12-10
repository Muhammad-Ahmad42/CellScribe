import { NORTH, SOUTH } from "@/lib/session/mocks/mock-directory";

import type {
  NotificationPreference,
  NotificationPreferenceKind,
  NotificationPreferences,
} from "../schemas/notification-preferences-schema";

const row = (
  event_kind: NotificationPreferenceKind,
  email: boolean,
): NotificationPreference => ({
  event_kind,
  channels: { email },
  locked: false,
});

const serviceAlerts: NotificationPreference = {
  event_kind: "service_alert",
  channels: { email: true },
  locked: true,
};

const four = (report: boolean): NotificationPreference[] => [
  row("approval_requested", true),
  row("alert", true),
  row("report_sent", report),
  row("quarantine_held", true),
];

export const notificationPreferencesFixtures = {
  northRegion: { workspace_id: NORTH.id, preferences: four(true) },
  southRegion: {
    workspace_id: SOUTH.id,
    preferences: [row("alert", true), row("report_sent", false)],
  },
  workspaceAdmin: {
    workspace_id: NORTH.id,
    preferences: [...four(true), serviceAlerts],
  },
  defaults: { workspace_id: NORTH.id, preferences: four(true) },
  empty: { workspace_id: NORTH.id, preferences: [] },
} satisfies Record<string, NotificationPreferences>;
// J2's fixtures (J2 §6): North's four rows on, South's viewer with alerts and reports, the admin's locked row, defaults, none.
