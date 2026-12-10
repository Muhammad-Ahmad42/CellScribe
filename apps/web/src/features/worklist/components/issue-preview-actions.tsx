"use client";

import Link from "next/link";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { hrefFor } from "@/lib/navigation";

import { usePreviewAssign } from "../hooks/use-preview-assign";
import { fillWords } from "../lib/format-figures";
import type { IssuePreviewWords } from "../lib/issue-preview-words";
import type { Issue } from "../lib/worklist-types";
import { WorklistAssignMenu } from "./worklist-assign-menu";

type IssuePreviewActionsProps = {
  workspaceId: string;
  issue: Issue;
  phone: boolean;
  words: IssuePreviewWords;
};

export function IssuePreviewActions(props: IssuePreviewActionsProps) {
  const { workspaceId, issue, phone, words } = props;
  const assign = usePreviewAssign(workspaceId, issue, words);
  const cell = issue.cell.name;
  const { own } = words;
  const href = hrefFor("worklist.issue", { workspaceId, issueId: issue.id });
  const button = (
    <ActionButton
      size={phone ? "md" : "sm"}
      block={phone}
      allowed={assign.allowed}
      reason={assign.reason}
      aria-label={fillWords(own.assignName, { cell })}
    >
      {own.menu.assign}
    </ActionButton>
  );
  return (
    <div className="mt-auto flex gap-2 max-tablet:flex-col">
      <Button asChild kind="primary" size={phone ? "md" : "sm"} block={phone}>
        <Link href={href} aria-label={fillWords(own.openName, { cell })}>
          {own.open}
        </Link>
      </Button>
      {assign.allowed ? (
        <WorklistAssignMenu
          trigger={button}
          people={assign.people}
          me={assign.me}
          current={assign.current}
          words={own.menu}
          open={assign.menuOpen}
          onOpenChange={assign.setMenuOpen}
          onPick={assign.pick}
        />
      ) : (
        button
      )}
    </div>
  );
}
// O16's actions (O16 §4, §7): "Open issue analysis" to D4 and "Assign" with the team's menu, disabled with its reason when withheld.
