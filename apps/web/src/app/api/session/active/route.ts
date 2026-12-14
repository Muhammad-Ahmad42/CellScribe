import { type NextRequest, NextResponse } from "next/server";

import {
  notConfigured,
  notSignedIn,
  sameOrigin,
} from "@/lib/session/server/problem-response";
import { readSessionConfig } from "@/lib/session/server/session-config";
import { accessOf, settle } from "@/lib/session/server/session-access";
import { endHeaders, markActive } from "@/lib/session/server/session-record";
import { writeRecord } from "@/lib/session/server/session-cookie";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const config = readSessionConfig();
  if (config === null) return notConfigured();
  const refused = sameOrigin(request, config.publicUrl);
  if (refused) return refused;
  const access = await accessOf(request, fetch, config);
  if (!access.signedIn) return settle(notSignedIn(), config, access);
  const record = markActive(access.record, Date.now());
  const response = new NextResponse(null, {
    status: 204,
    headers: endHeaders(record),
  });
  await writeRecord(response, config.secret, record);
  return response;
}
// POST /api/session/active: the activity mark, the only call that moves the idle clock; it answers with the end times.
