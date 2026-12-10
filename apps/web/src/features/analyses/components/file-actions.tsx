"use client";

import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { ProgressWords } from "../lib/progress-words";
import { GatedSmallLink } from "./gated-small-link";

type FileActionsProps = {
  workspaceId: string;
  loadId: string | null;
  words: ProgressWords;
};

export function FileActions({ workspaceId, loadId, words }: FileActionsProps) {
  const mayRead = useCan("loads.read");
  const mayMap = useCan("sources.read");
  const health = loadId
    ? hrefFor("analyses.dataHealth", { workspaceId, loadId })
    : null;
  return (
    <>
      {health ? (
        <GatedSmallLink
          href={health}
          allowed={mayRead}
          reason={words.access.health}
        >
          {words.failure.openHealth}
        </GatedSmallLink>
      ) : null}
      <GatedSmallLink
        href={hrefFor("settings.fileFormats", { workspaceId })}
        allowed={mayMap}
        reason={words.access.mapping}
      >
        {words.failure.openMapping}
      </GatedSmallLink>
    </>
  );
}
// A file that could not be read (E5 §7): links to its data health and mapping, disabled with a reason without access.
