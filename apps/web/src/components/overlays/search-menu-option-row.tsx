"use client";

import { useEffect, useRef } from "react";

import { Icon } from "@/components/ui/icon";
import { checkGlyph } from "@/components/ui/icons";
import { tv } from "@/lib/styling/variants";

import { menuItemStyles } from "./menu-panel";
import { Tooltip } from "./tooltip";
import { useCutText } from "./use-cut-text";
import type { SearchMenuOption } from "./use-search-menu";

const row = tv({
  extend: menuItemStyles,
  base: "aria-selected:bg-primary-soft",
  variants: { variant: { popover: "", sheet: "h-sheet-item" } },
});

const followHighlight = () => undefined;

type SearchMenuOptionRowProps = {
  id: string;
  option: SearchMenuOption;
  variant: "popover" | "sheet";
  active: boolean;
  named: boolean;
  onHighlight: () => void;
  onChoose: () => void;
  onEscape?: () => void;
};

export function SearchMenuOptionRow({
  id,
  option,
  variant,
  active,
  named,
  onHighlight,
  onChoose,
  onEscape,
}: SearchMenuOptionRowProps) {
  const sheet = variant === "sheet";
  const { text, ask, tip } = useCutText();
  const touch = useRef(false);
  const askLatest = useRef(ask);
  useEffect(() => {
    askLatest.current = ask;
  });
  useEffect(
    () => askLatest.current(active && named && !touch.current),
    [active, named],
  );
  return (
    <Tooltip
      content={option.name ?? option.label}
      describes={false}
      side={sheet ? "bottom" : "end"}
      onEscape={onEscape ?? (() => ask(false))}
      open={tip.open && active}
      onOpenChange={followHighlight}
    >
      <li
        id={id}
        role="option"
        aria-selected={active}
        aria-label={option.name}
        className={row({ variant })}
        onPointerMove={(event) => {
          touch.current = event.pointerType === "touch";
          onHighlight();
        }}
        onClick={onChoose}
      >
        <span
          ref={sheet ? undefined : text}
          className={sheet ? "flex min-w-0 flex-col" : "min-w-0 truncate"}
        >
          <span
            ref={sheet ? text : undefined}
            className={sheet ? "truncate font-medium" : undefined}
          >
            {option.label}
          </span>
          {sheet ? " " : null}
          {option.detail ? (
            <span
              className={
                sheet ? "text-meta text-text-muted" : "text-text-muted"
              }
            >
              {option.detail}
            </span>
          ) : null}
        </span>
        {option.current ? (
          <Icon
            glyph={checkGlyph}
            size={sheet ? "lg" : "md"}
            className="ms-auto text-primary-text"
          />
        ) : null}
      </li>
    </Tooltip>
  );
}
// One SearchMenu option (P95): the label and its detail; while highlighted and cut, its full name in a Tooltip (B58).
