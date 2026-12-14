import { type NextRequest, NextResponse } from "next/server";

import { exchangeCode, safeReturn, type Trip } from "@/lib/session/server/oidc";
import {
  clearTrip,
  readTrip,
  writeRecord,
} from "@/lib/session/server/session-cookie";
import { readSessionConfig } from "@/lib/session/server/session-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function asTrip(value: unknown): Trip | null {
  if (typeof value !== "object" || value === null) return null;
  const { state, verifier, returnTo } = value as Record<string, unknown>;
  if (typeof state !== "string" || typeof verifier !== "string") return null;
  return { state, verifier, returnTo: safeReturn(String(returnTo ?? "/")) };
}

export async function GET(request: NextRequest) {
  const config = readSessionConfig();
  if (config === null) {
    return new NextResponse("Live sign-in is not set up.", { status: 503 });
  }
  const failed = () => {
    const back = NextResponse.redirect(`${config.publicUrl}/sign-in-failed`);
    clearTrip(back);
    return back;
  };
  const query = request.nextUrl.searchParams;
  const trip = asTrip(await readTrip(request, config.secret));
  const code = query.get("code");
  if (!trip || !code || query.get("state") !== trip.state) return failed();
  const record = await exchangeCode(fetch, config, code, trip);
  if (record === null) return failed();
  const response = NextResponse.redirect(`${config.publicUrl}${trip.returnTo}`);
  await writeRecord(response, config.secret, record);
  clearTrip(response);
  return response;
}
// GET /auth/callback: checks the state, trades the code for tokens with the PKCE verifier, and stores them in the encrypted cookie.
