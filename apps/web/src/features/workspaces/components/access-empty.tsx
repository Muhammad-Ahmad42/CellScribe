"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { fillTemplate } from "@/lib/format";

import type { WorkspaceAccessWords } from "../lib/workspace-access-words";

type AccessEmptyProps = {
  words: WorkspaceAccessWords["empty"];
  organisation: string;
  workspace: string | null;
  onAdd: (trigger: HTMLElement) => void;
  onShowAll: () => void;
};

export function AccessEmpty(props: AccessEmptyProps) {
  const { words, organisation, workspace, onAdd, onShowAll } = props;
  const title = workspace
    ? fillTemplate(words.titleOne, { workspace })
    : words.title;
  return (
    <Card padding="screen" className="flex flex-col items-start gap-2">
      <span className="font-semibold">{title}</span>
      <span className="text-meta text-text-muted">
        {fillTemplate(words.line, { organisation })}
      </span>
      <div className="mt-auto flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={(event) => onAdd(event.currentTarget)}>
          {words.add}
        </Button>
        {workspace ? (
          <Button kind="tertiary" size="sm" onClick={onShowAll}>
            {words.all}
          </Button>
        ) : null}
      </div>
    </Card>
  );
}
// I2's empty states (I2 §8): nobody has access, or nobody in the chosen workspace with "Show all workspaces"; both offer "Add a person".
