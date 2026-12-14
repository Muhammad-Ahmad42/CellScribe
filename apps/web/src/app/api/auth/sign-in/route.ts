import { type NextRequest, NextResponse } from "next/server";

import { authorizeUrl, newTrip } from "@/lib/session/server/oidc";
import { writeTrip } from "@/lib/session/server/session-cookie";
import { readSessionConfig } from "@/lib/session/server/session-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const config = readSessionConfig();
  if (config === null) {
    return new NextResponse("Live sign-in is not set up.", { status: 503 });
  }
  const query = request.nextUrl.searchParams;
  const trip = newTrip(query.get("returnTo"));
  const target = await authorizeUrl(config, trip, query.get("hint"));
  const response = NextResponse.redirect(target);
  await writeTrip(response, config.secret, trip);
  return response;
}
// GET /auth/sign-in: starts the authorization code flow with PKCE and sends the browser to Keycloak.
