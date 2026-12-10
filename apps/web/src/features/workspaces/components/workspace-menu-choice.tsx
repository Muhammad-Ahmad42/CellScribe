"use client";

import type { Ref } from "react";

import { MenuItem } from "@/components/overlays/menu-item";
import { Tooltip } from "@/components/overlays/tooltip";
import { useCutText } from "@/components/overlays/use-cut-text";
import { Icon } from "@/components/ui/icon";
import { checkGlyph } from "@/components/ui/icons";

import { choiceName, roleDetail } from "../lib/choice-words";
import type { WorkspaceSwitcherWords } from "../lib/switcher-words";
import type { WorkspaceChoice } from "../lib/workspace-choices";

type WorkspaceMenuChoiceProps = {
  choice: WorkspaceChoice;
  words: WorkspaceSwitcherWords;
  ref?: Ref<HTMLDivElement>;
  onChoose: (choice: WorkspaceChoice) => void;
  onEscape: () => void;
};

export function WorkspaceMenuChoice({
  choice,
  words,
  ref,
  onChoose,
  onEscape,
}: WorkspaceMenuChoiceProps) {
  const { text, tip } = useCutText();
  return (
    <Tooltip
      content={choiceName(choice, words)}
      describes={false}
      side="end"
      onEscape={onEscape}
      {...tip}
    >
      <MenuItem
        ref={ref}
        role="menuitemradio"
        aria-checked={choice.current}
        aria-label={choiceName(choice, words)}
        textValue={choice.name}
        onSelect={() => onChoose(choice)}
        trailing={
          choice.current ? (
            <Icon glyph={checkGlyph} className="text-primary-text" />
          ) : null
        }
      >
        <span ref={text} className="min-w-0 truncate">
          {choice.name}
          <span className="text-text-muted">{roleDetail(choice, words)}</span>
        </span>
      </MenuItem>
    </Tooltip>
  );
}
// One O1 item: a menuitemradio with the name, then the role in Mist, cut to one line with both in a Tooltip (O1 §4.1, B58).
