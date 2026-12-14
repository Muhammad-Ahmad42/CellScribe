import * as SecureStore from "expo-secure-store";
import { z } from "zod";

import { deviceSessionSchema, type VaultContents } from "../session-schema";

const KEYS = {
  server: "cs.server",
  deviceToken: "cs.device_token",
  session: "cs.session",
  notice: "cs.notice",
} as const;

const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

const noticeSchema = z.union([
  z.object({
    reason: z.literal("revoked"),
    workspaceName: z.string(),
    deletedCount: z.number().int(),
  }),
  z.object({ reason: z.literal("signedOut") }),
]);

function parseJson<T>(raw: string | null, schema: z.ZodType<T>): T | null {
  if (!raw) return null;
  try {
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

const read = (key: string) => SecureStore.getItemAsync(key, OPTIONS);

async function put(key: string, value: string | null): Promise<void> {
  if (value === null) return SecureStore.deleteItemAsync(key, OPTIONS);
  return SecureStore.setItemAsync(key, value, OPTIONS);
}

export async function readVault(): Promise<VaultContents> {
  const [server, deviceToken, session, notice] = await Promise.all([
    read(KEYS.server),
    read(KEYS.deviceToken),
    read(KEYS.session),
    read(KEYS.notice),
  ]);
  return {
    server,
    deviceToken,
    session: parseJson(session, deviceSessionSchema),
    notice: parseJson(notice, noticeSchema),
  };
}

export async function writeVault(
  contents: Partial<VaultContents>,
): Promise<void> {
  if (contents.server !== undefined) await put(KEYS.server, contents.server);
  if (contents.session !== undefined)
    await put(
      KEYS.session,
      contents.session && JSON.stringify(contents.session),
    );
  if (contents.notice !== undefined)
    await put(KEYS.notice, contents.notice && JSON.stringify(contents.notice));
  if (contents.deviceToken !== undefined)
    await put(KEYS.deviceToken, contents.deviceToken);
}

export async function clearVault(
  notice: VaultContents["notice"],
): Promise<void> {
  await put(KEYS.notice, notice && JSON.stringify(notice));
  await put(KEYS.deviceToken, null);
  await put(KEYS.session, null);
}
// The vault on the phone's Keystore through expo-secure-store: the token is written last and deleted first; the only file that holds it.
