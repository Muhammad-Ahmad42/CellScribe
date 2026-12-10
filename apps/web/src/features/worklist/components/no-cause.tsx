import { statusUnknownGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { hrefFor } from "@/lib/navigation";

import type { IssueWords } from "../lib/issue-words";
import type { Issue } from "../lib/worklist-types";
import { GatedLink } from "./gated-link";

type NoCauseProps = { workspaceId: string; issue: Issue; words: IssueWords };

export function NoCause({ workspaceId, issue, words }: NoCauseProps) {
  const missing = issue.not_enough_data;
  return (
    <div className="flex flex-col items-start gap-2">
      <Pill tone="outline" icon={statusUnknownGlyph}>
        {words.own.noCause}
      </Pill>
      <span className="text-meta text-text-muted">{missing?.reason}</span>
      {missing ? (
        <GatedLink
          workspaceId={workspaceId}
          capability="loads.read"
          href={hrefFor("analyses.dataHealth", {
            workspaceId,
            loadId: missing.load_id,
          })}
          words={words.shared}
          kind="tertiary"
          size="sm"
          className="-ms-3"
        >
          {words.own.seeMissing}
        </GatedLink>
      ) : null}
    </div>
  );
}
// Not enough data for a cause (D4 §8; Cards board): "No likely cause", the reason, and See what is missing.
