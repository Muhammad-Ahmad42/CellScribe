import {
  type components,
  notificationPreferenceKindValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type NotificationPreferences =
  components["schemas"]["NotificationPreferences"];
export type NotificationPreference =
  components["schemas"]["NotificationPreference"];
export type NotificationPreferenceKind =
  components["schemas"]["NotificationPreferenceKind"];
export type NotificationPreferencesUpdate =
  components["schemas"]["NotificationPreferencesUpdate"];

export const PREFERENCE_KINDS = notificationPreferenceKindValues;

const kind = z.enum(notificationPreferenceKindValues);
const channels = z.object({
  email: z.boolean(),
  chat: z.optional(z.boolean()),
});

export const notificationPreferencesSchema = z.object({
  workspace_id: z.uuid(),
  preferences: z.array(
    z.object({ event_kind: kind, channels, locked: z.boolean() }),
  ),
});

export type PreferenceValues = { email: Record<string, boolean> };

export function valuesOf(answer: NotificationPreferences): PreferenceValues {
  const email: Record<string, boolean> = {};
  for (const row of answer.preferences) {
    email[row.event_kind] = row.locked || row.channels.email;
  }
  return { email };
}

export function toUpdate(
  answer: NotificationPreferences,
  values: PreferenceValues,
): NotificationPreferencesUpdate {
  return {
    preferences: answer.preferences.map((row) => ({
      event_kind: row.event_kind,
      channels: { email: row.locked || values.email[row.event_kind] === true },
    })),
  };
}
// J2's shapes (J2 §6): the preferences read and the whole set sent back, checked by Zod, and the form's values from them.
