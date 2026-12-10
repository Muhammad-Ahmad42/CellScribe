"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";

import { AccessSkeleton } from "@/components/feedback/access-skeleton";
import type { AccessWords } from "@/components/feedback/access-words";
import { PageNotFound } from "@/components/feedback/page-not-found";
import type { AreaId, SettingsGroup } from "@/config/navigation";
import {
  firstAllowed,
  paramsFor,
  scopeFromParams,
  tryHrefFor,
  useNavigationAccess,
} from "@/lib/navigation";
import { useMe, useSessionStatus } from "@/lib/session";

type AreaRedirectProps = {
  area: AreaId;
  section?: SettingsGroup;
  words: AccessWords;
};

export function AreaRedirect({ area, section, words }: AreaRedirectProps) {
  const scope = scopeFromParams(useParams() ?? {});
  const access = useNavigationAccess(scope);
  const me = useMe();
  const { status } = useSessionStatus();
  const router = useRouter();
  const ready = status === "ready";
  const stranger = ready && scope !== null && access.member === false;
  const target =
    ready && !stranger ? firstAllowed(area, access, section) : null;
  const href = target
    ? tryHrefFor(target.id, paramsFor(me, scope), target.settings?.search)
    : null;
  useEffect(() => {
    if (href) router.replace(href);
  }, [href, router]);
  if (ready && !href) return <PageNotFound words={words} />;
  return <AccessSkeleton label={words.start.opening} />;
}
// Opens an area's or a section's first allowed page in place of its bare address (06 §3.3): /w/…/settings, /org/… and /account.
