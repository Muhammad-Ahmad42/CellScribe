"use client";

import { MenuLabel } from "@/components/overlays/menu-label";
import { Tooltip } from "@/components/overlays/tooltip";
import { useCutText } from "@/components/overlays/use-cut-text";

type UserMenuHeadProps = {
  id: string;
  name: string;
  line: string | null;
  onEscape: () => void;
};

export const headDescription = (id: string, line: string | null) =>
  line ? `${id}-name ${id}-line` : `${id}-name`;

export function UserMenuHead({ id, name, line, onEscape }: UserMenuHeadProps) {
  const { text: nameText, tip: nameTip } = useCutText();
  const { text: lineText, tip: lineTip } = useCutText();
  return (
    <MenuLabel className="flex flex-col pb-menu-item-pad text-body text-text">
      <Tooltip
        content={name}
        describes={false}
        onEscape={onEscape}
        {...nameTip}
      >
        <span
          ref={nameText}
          id={`${id}-name`}
          className="truncate text-card-heading"
        >
          {name}
        </span>
      </Tooltip>
      {line ? (
        <Tooltip
          content={line}
          describes={false}
          onEscape={onEscape}
          {...lineTip}
        >
          <span
            ref={lineText}
            id={`${id}-line`}
            className="truncate text-meta text-text-muted"
          >
            {line}
          </span>
        </Tooltip>
      ) : null}
    </MenuLabel>
  );
}
// O2's head (Glass board): the name and "{role} · {workspace}", one line each with a Tooltip while cut (B58), describing the menu.
