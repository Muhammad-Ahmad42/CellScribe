"use client";

import type { Ref } from "react";

import { menuItemStyles } from "@/components/overlays/menu-panel";
import { Tooltip } from "@/components/overlays/tooltip";
import { useCutText } from "@/components/overlays/use-cut-text";
import { Icon } from "@/components/ui/icon";
import { checkGlyph } from "@/components/ui/icons";

import { choiceName } from "../lib/choice-words";
import type { WorkspaceSwitcherWords } from "../lib/switcher-words";
import type { WorkspaceChoice } from "../lib/workspace-choices";

type WorkspaceSheetRowProps = {
  choice: WorkspaceChoice;
  words: WorkspaceSwitcherWords;
  ref?: Ref<HTMLButtonElement>;
  onChoose: (choice: WorkspaceChoice) => void;
};

export function WorkspaceSheetRow({
  choice,
  words,
  ref,
  onChoose,
}: WorkspaceSheetRowProps) {
  const { text, tip } = useCutText();
  return (
    <Tooltip content={choice.name} describes={false} {...tip}>
      <button
        ref={ref}
        type="button"
        aria-current={choice.current || undefined}
        aria-label={choiceName(choice, words)}
        className={menuItemStyles({ size: "sheet" })}
        onClick={() => onChoose(choice)}
      >
        <span className="flex min-w-0 flex-col">
          <span ref={text} className="truncate font-medium">
            {choice.name}
          </span>{" "}
          <span className="text-meta text-text-muted">{choice.role}</span>
        </span>
        {choice.current ? (
          <Icon
            glyph={checkGlyph}
            size="lg"
            className="ms-auto text-primary-text"
          />
        ) : null}
      </button>
    </Tooltip>
  );
}
// One O1 phone row (Glass board): 48 high, the name over the role, the name cut to one line with a Tooltip (O1 §4.3, B58).
