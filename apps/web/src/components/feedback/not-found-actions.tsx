"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { Button } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";
import { hrefFor, START_PATH } from "@/lib/navigation";
import { useMe } from "@/lib/session";

import type { AccessWords } from "./access-words";

export function NotFoundActions({ words }: { words: AccessWords }) {
  const pathname = usePathname();
  const me = useMe();
  const several = (me?.workspaces.length ?? 0) > 1;
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <span className="text-meta text-text-muted">
        {words.notFound.address}
      </span>
      <DeferredTooltip content={pathname}>
        <p
          tabIndex={0}
          className="line-clamp-3 rounded-sm font-mono text-secondary break-all focus-visible:focus-ring"
        >
          {pathname}
        </p>
      </DeferredTooltip>
      <Button asChild kind="primary" block touch className="mt-2">
        <Link href={START_PATH}>{words.notFound.home}</Link>
      </Button>
      {several ? (
        <TextLink asChild>
          <Link href={hrefFor("onboarding.chooseWorkspace")}>
            {words.notFound.chooseWorkspace}
          </Link>
        </TextLink>
      ) : null}
    </div>
  );
}
// A9's body (A9 §4): the address tried, whole in a tooltip, Go to Home and, with several memberships, Choose a workspace.
