import * as Crypto from "expo-crypto";

import { toBase64Url } from "../lib/base64url";

const TOKEN_BYTES = 32;

export async function makeDeviceToken(): Promise<string> {
  return toBase64Url(await Crypto.getRandomBytesAsync(TOKEN_BYTES));
}

export async function makeIdempotencyKey(): Promise<string> {
  return Crypto.randomUUID();
}

export async function createEncryptedStore(): Promise<void> {
  return undefined;
}
// The phone's set-up on the phone: a 256-bit device token and an idempotency key from expo-crypto; the SQLCipher store is 7.3's.
