import * as SecureStore from "expo-secure-store";

import { randomHex } from "./uuid7";

const KEY = "cs.db_key";
const KEY_BYTES = 32;

const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

export const isDbKey = (value: string | null): value is string =>
  value !== null && /^[0-9a-f]{64}$/.test(value);

export async function readOrCreateDbKey(): Promise<string> {
  const stored = await SecureStore.getItemAsync(KEY, OPTIONS);
  if (isDbKey(stored)) return stored;
  const fresh = randomHex(KEY_BYTES);
  await SecureStore.setItemAsync(KEY, fresh, OPTIONS);
  return fresh;
}

export async function deleteDbKey(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY, OPTIONS);
}
// The database key in the vault: 256 random bits from expo-crypto, made once, kept in SecureStore, deleted with the database.
