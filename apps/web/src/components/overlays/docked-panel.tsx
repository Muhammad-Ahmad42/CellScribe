"use client";

import { m } from "motion/react";
import {
  useId,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import { IconButton } from "@/components/ui/icon-button";
import {
  chevronDownGlyph,
  chevronUpGlyph,
  xGlyph,
} from "@/components/ui/icons";
import { mergeClasses } from "@/lib/styling/variants";

import { useSlidePreset } from "./overlay-motion";

type DockedPanelProps = Omit<
  ComponentProps<"section">,
  | "title"
  | "children"
  | "onAnimationStart"
  | "onDrag"
  | "onDragStart"
  | "onDragEnd"
> & {
  title: string;
  summary?: ReactNode;
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  expandLabel: string;
  collapseLabel: string;
  closeLabel?: string;
  onClose?: () => void;
  footer?: ReactNode;
  children: ReactNode;
};

export function DockedPanel({
  title,
  summary,
  expanded,
  onExpandedChange,
  expandLabel,
  collapseLabel,
  closeLabel,
  onClose,
  footer,
  className,
  children,
  ...rest
}: DockedPanelProps) {
  const id = useId();
  const preset = useSlidePreset("bottom", true);
  const collapseOnEscape = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape" || !expanded) return;
    onExpandedChange(false);
    document.getElementById(`${id}-toggle`)?.focus();
  };
  return (
    <div className="pointer-events-none fixed inset-x-4 top-0 bottom-bottombar z-(--z-sticky) flex items-end justify-end pt-topbar-phone pb-2 tablet:inset-0 tablet:p-dialog-viewport tablet:pt-topbar-app">
      <m.section
        {...rest}
        {...preset}
        aria-labelledby={`${id}-title`}
        onKeyDown={collapseOnEscape}
        className={mergeClasses(
          "pointer-events-auto flex max-h-full min-h-bar w-full flex-col gap-3 rounded-lg glass p-4 text-text tablet:max-w-dialog [body:has([data-glass-overlay=modal])_&]:backdrop-filter-none",
          className,
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-col">
            <h2
              id={`${id}-title`}
              tabIndex={-1}
              className="text-dialog-title outline-none"
            >
              {title}
            </h2>
            {summary ? (
              <div className="text-secondary text-text-muted tabular-nums">
                {summary}
              </div>
            ) : null}
          </div>
          <div className="-me-2 flex shrink-0">
            <IconButton
              id={`${id}-toggle`}
              icon={expanded ? chevronDownGlyph : chevronUpGlyph}
              label={expanded ? collapseLabel : expandLabel}
              size="sm"
              aria-expanded={expanded}
              aria-controls={`${id}-body`}
              onClick={() => onExpandedChange(!expanded)}
            />
            {closeLabel && onClose ? (
              <IconButton
                icon={xGlyph}
                label={closeLabel}
                size="sm"
                onClick={onClose}
              />
            ) : null}
          </div>
        </div>
        <div
          id={`${id}-body`}
          hidden={!expanded}
          className="-m-1 min-h-0 overflow-y-auto p-1"
        >
          {children}
        </div>
        {expanded && footer ? (
          <div className="flex flex-wrap items-center gap-3 border-t border-glass-line pt-3">
            {footer}
          </div>
        ) : null}
      </m.section>
    </div>
  );
}
// The DockedPanel (P104): a non-modal glass panel docked at the bottom inline end, expanded or collapsed to its head.
