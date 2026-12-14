import { preferenceFixtures } from "../mocks/preferences.fixtures";
import { preferencesSchema, type Preferences } from "../preferences-schema";

let stored: Preferences = preferenceFixtures.defaults;

export async function readPreferences(): Promise<Preferences> {
  return stored;
}

export async function writePreferences(
  next: Partial<Preferences>,
): Promise<void> {
  stored = preferencesSchema.parse({ ...stored, ...next });
}

export function resetStoredPreferences(): void {
  stored = preferenceFixtures.defaults;
}
// The preferences kept in memory on mock data: they outlast a restart of the stores, not of the app.
