"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { entryForPath, hrefFor, isSafePath } from "@/lib/navigation";
import { useSessionStatus } from "@/lib/session";

const ENDED = new Set(["idle", "limit", "lost"]);

export function returnToOf(pathname: string, search: string): string {
  const path = isSafePath(pathname) ? pathname : "/";
  const query = search.split("#")[0] ?? "";
  return query.startsWith("?") && query.length > 1 ? `${path}${query}` : path;
}

export function useSessionEndRedirect() {
  const { status, reason } = useSessionStatus();
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (status !== "expired" || !reason || !ENDED.has(reason)) return;
    if (entryForPath(pathname)?.scope === "public") return;
    const returnTo = returnToOf(pathname, window.location.search);
    router.replace(hrefFor("auth.sessionExpired", {}, { returnTo }));
  }, [status, reason, pathname, router]);
}
// When the session ends by idling, its limit or a 401, A6 replaces the page with returnTo, the same-origin path and query, never the hash.
