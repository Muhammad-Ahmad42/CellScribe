import { NextResponse } from "next/server";

export function problem(
  status: number,
  type: string,
  title: string,
  headers: Record<string, string> = {},
): NextResponse {
  return new NextResponse(JSON.stringify({ type, title, status }), {
    status,
    headers: {
      "Content-Type": "application/problem+json",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

export const notSignedIn = () =>
  problem(401, "/problems/unauthenticated", "You are not signed in.");

export const notConfigured = () =>
  problem(
    503,
    "/problems/upstream-unavailable",
    "The web tier is not set up for the live API.",
  );

export const upstreamDown = () =>
  problem(
    502,
    "/problems/upstream-unavailable",
    "The API did not answer. Nothing was changed by this request that you can see.",
  );

export function sameOrigin(
  request: Request,
  publicUrl: string,
): NextResponse | null {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS")
    return null;
  const origin = request.headers.get("origin");
  const marked = request.headers.get("x-cellscribe-request") === "1";
  if (origin ? origin === new URL(publicUrl).origin : marked) return null;
  return problem(
    403,
    "/problems/forbidden",
    "The request came from another origin.",
  );
}
// Problem+json answers for the web tier's own failures, and the origin check for state-changing calls (ADR 0005 §6).
