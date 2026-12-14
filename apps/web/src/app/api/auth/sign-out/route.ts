import { type NextRequest, NextResponse } from "next/server";

import { endSession } from "@/lib/session/server/end-session";
import { readSessionConfig } from "@/lib/session/server/session-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const config = readSessionConfig();
  if (config === null) {
    return new NextResponse("Live sign-in is not set up.", { status: 503 });
  }
  const response = NextResponse.redirect(`${config.publicUrl}/sign-in`);
  await endSession(fetch, request, config, response);
  return response;
}
// GET /auth/sign-out: ends the Keycloak session and the cookie, then shows the sign-in page.
