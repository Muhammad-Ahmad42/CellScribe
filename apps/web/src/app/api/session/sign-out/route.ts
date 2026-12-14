import { type NextRequest, NextResponse } from "next/server";

import { endSession } from "@/lib/session/server/end-session";
import {
  notConfigured,
  sameOrigin,
} from "@/lib/session/server/problem-response";
import { readSessionConfig } from "@/lib/session/server/session-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const config = readSessionConfig();
  if (config === null) return notConfigured();
  const refused = sameOrigin(request, config.publicUrl);
  if (refused) return refused;
  const response = new NextResponse(null, { status: 204 });
  await endSession(fetch, request, config, response);
  return response;
}
// POST /api/session/sign-out: ends the Keycloak session and clears the cookie, for the session store's sign out.
