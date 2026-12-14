import type { NextRequest, NextResponse } from "next/server";

import { type Fetcher, refreshTokens } from "./oidc";
import { clearRecord, readRecord, writeRecord } from "./session-cookie";
import type { SessionConfig } from "./session-config";
import {
  isLive,
  REFRESH_MARGIN_MS,
  type SessionRecord,
} from "./session-record";

export type Access =
  | { signedIn: false }
  | { signedIn: true; record: SessionRecord; renewed: boolean };

export async function accessOf(
  request: NextRequest,
  fetcher: Fetcher,
  config: SessionConfig,
): Promise<Access> {
  const now = Date.now();
  const record = await readRecord(request, config.secret);
  if (record === null || !isLive(record, now)) return { signedIn: false };
  if (record.accessExpiresAt - now > REFRESH_MARGIN_MS) {
    return { signedIn: true, record, renewed: false };
  }
  const next = await refreshTokens(fetcher, config, record);
  if (next === null) return { signedIn: false };
  return { signedIn: true, record: next, renewed: true };
}

export async function settle(
  response: NextResponse,
  config: SessionConfig,
  access: Access,
): Promise<NextResponse> {
  if (!access.signedIn) clearRecord(response);
  else if (access.renewed)
    await writeRecord(response, config.secret, access.record);
  return response;
}
// The signed-in record of a request, its access token renewed with the refresh token near expiry; settle writes the renewed cookie back.
