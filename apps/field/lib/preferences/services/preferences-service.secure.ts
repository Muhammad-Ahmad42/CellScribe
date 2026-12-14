import * as SecureStore from "expo-secure-store";

import { preferenceFixtures } from "../mocks/preferences.fixtures";
import { preferencesSchema, type Preferences } from "../preferences-schema";

const KEY = "cs.preferences";

export async function readPreferences(): Promise<Preferences> {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    const parsed = preferencesSchema.safeParse(raw ? JSON.parse(raw) : null);
    return parsed.success ? parsed.data : preferenceFixtures.defaults;
  } catch {
    return preferenceFixtures.defaults;
  }
}

export async function writePreferences(
  next: Partial<Preferences>,
): Promise<void> {
  const merged = preferencesSchema.parse({
    ...(await readPreferences()),
    ...next,
  });
  await SecureStore.setItemAsync(KEY, JSON.stringify(merged));
}
// The theme and distance unit kept on the phone through SecureStore, so they outlast a restart of the app; a wipe leaves them.
