import { NextResponse, type NextRequest } from "next/server";

import {
  buildContentSecurityPolicy,
  createNonce,
} from "@/lib/security/content-security-policy";
import { GROUND_HEADER, groundFor } from "@/lib/theme/appearance";

export function proxy(request: NextRequest) {
  const nonce = createNonce();
  const policy = buildContentSecurityPolicy({
    nonce,
    isDevelopment: process.env.NODE_ENV === "development",
  });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", policy);
  requestHeaders.set(GROUND_HEADER, groundFor(request.nextUrl.pathname));

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export const config = {
  matcher: ["/((?!api/|api$|_next/static|_next/image|favicon\\.ico$).*)"],
};
// Request proxy: sets the nonce, the policy and the ground on every page request, prefetches included, over anything the client sent.
