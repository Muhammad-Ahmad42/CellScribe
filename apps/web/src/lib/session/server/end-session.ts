import type { NextRequest, NextResponse } from "next/server";

import { endIdentitySession, type Fetcher } from "./oidc";
import { clearRecord, readRecord } from "./session-cookie";
import type { SessionConfig } from "./session-config";

export async function endSession(
  fetcher: Fetcher,
  request: NextRequest,
  config: SessionConfig,
  response: NextResponse,
): Promise<void> {
  const record = await readRecord(request, config.secret);
  if (record !== null) await endIdentitySession(fetcher, config, record);
  clearRecord(response);
}
// Ends a signed-in person's identity session and clears the cookie on the given response.
