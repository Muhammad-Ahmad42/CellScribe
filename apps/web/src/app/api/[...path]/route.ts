import { type NextRequest, NextResponse } from "next/server";

import {
  downstreamHeaders,
  isForwardable,
  upstreamHeaders,
  upstreamUrl,
} from "@/lib/session/server/forward";
import {
  notConfigured,
  notSignedIn,
  problem,
  sameOrigin,
  upstreamDown,
} from "@/lib/session/server/problem-response";
import { readSessionConfig } from "@/lib/session/server/session-config";
import {
  type Access,
  accessOf,
  settle,
} from "@/lib/session/server/session-access";
import { endHeaders } from "@/lib/session/server/session-record";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ path: string[] }> };
type Config = NonNullable<ReturnType<typeof readSessionConfig>>;
type SignedIn = Extract<Access, { signedIn: true }>;

const NO_BODY = new Set(["GET", "HEAD"]);

async function relay(
  request: NextRequest,
  path: string[],
  config: Config,
  access: SignedIn,
) {
  const headers = upstreamHeaders(request.headers);
  headers.set("Authorization", `Bearer ${access.record.accessToken}`);
  const method = request.method.toUpperCase();
  const body = NO_BODY.has(method) ? undefined : request.body;
  try {
    const upstream = await fetch(
      upstreamUrl(config.apiUrl, path, request.nextUrl.search),
      {
        method,
        headers,
        body,
        redirect: "manual",
        signal: request.signal,
        duplex: "half",
      } as RequestInit,
    );
    const out = downstreamHeaders(upstream.headers);
    for (const [name, value] of Object.entries(endHeaders(access.record))) {
      out.set(name, value);
    }
    const response = new NextResponse(upstream.body, {
      status: upstream.status,
      headers: out,
    });
    return settle(response, config, access);
  } catch {
    return settle(upstreamDown(), config, access);
  }
}

async function forward(request: NextRequest, context: Context) {
  const config = readSessionConfig();
  if (config === null) return notConfigured();
  const { path } = await context.params;
  if (!isForwardable(path)) {
    return problem(
      404,
      "/problems/not-found",
      "There is nothing at this address.",
    );
  }
  const refused = sameOrigin(request, config.publicUrl);
  if (refused) return refused;
  const access = await accessOf(request, fetch, config);
  if (!access.signedIn) return settle(notSignedIn(), config, access);

  return relay(request, path, config, access);
}

export {
  forward as DELETE,
  forward as GET,
  forward as HEAD,
  forward as PATCH,
  forward as POST,
  forward as PUT,
};
// The forwarder: /api/v1/** and signed links go to the API with the bearer token, streamed both ways, problems passed through.
