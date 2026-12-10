"use client";

import Link from "next/link";

import { TextLink } from "@/components/ui/text-link";
import { displayName } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useAccess, useCan } from "@/lib/session";

import { fill, instantText } from "../lib/cell-page-figures";
import type { CellEvent } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";

type CellPageEventWhatProps = {
  workspaceId: string;
  event: CellEvent;
  zone: string;
  words: CellPageWords["changes"];
};

function useTarget(workspaceId: string, event: CellEvent): string | null {
  const scope = { workspaceId };
  const changes = useAccess({
    capability: "changes.read",
    flag: "changes",
    scope,
  });
  const issues = useCan("issues.read", scope);
  const { ref } = event;
  if (ref?.kind === "issue" && issues) {
    return hrefFor("worklist.issue", { workspaceId, issueId: ref.id });
  }
  if (ref?.kind === "change" && changes) {
    return hrefFor("changes.verification", { workspaceId, changeId: ref.id });
  }
  return null;
}

export function CellPageEventWhat(props: CellPageEventWhatProps) {
  const { workspaceId, event, zone, words } = props;
  const href = useTarget(workspaceId, event);
  const title = displayName(event.title);
  const cleared =
    event.kind !== "alarm"
      ? null
      : event.cleared_at
        ? fill(words.cleared, {
            time: instantText(event.cleared_at, zone, words.dayTime),
          })
        : words.raised;
  return (
    <span className="flex min-w-0 flex-col whitespace-normal">
      {href ? (
        <TextLink asChild>
          <Link href={href}>{title}</Link>
        </TextLink>
      ) : (
        <span>{title}</span>
      )}
      {event.detail ? (
        <span className="text-meta text-text-muted">
          {displayName(event.detail)}
        </span>
      ) : null}
      {cleared ? (
        <span className="text-meta text-text-muted">{cleared}</span>
      ) : null}
    </span>
  );
}
// What changed in one log row (D5 §8): the title, a link to D4 or D10 when allowed, its detail, and an alarm's cleared or raised line.
