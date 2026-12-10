"use client";

import { m, type HTMLMotionProps } from "motion/react";
import type { ReactNode } from "react";

import { IconButton } from "@/components/ui/icon-button";
import { xGlyph } from "@/components/ui/icons";
import { mergeClasses } from "@/lib/styling/variants";

import { inverseActionStyles } from "./inverse-action";
import { useSlidePreset } from "./overlay-motion";

type BulkBarProps = Omit<HTMLMotionProps<"div">, "children"> & {
  label: string;
  count: ReactNode;
  clearLabel: string;
  onClear: () => void;
  children: ReactNode;
};

export function BulkBar({
  label,
  count,
  clearLabel,
  onClear,
  className,
  children,
  ...rest
}: BulkBarProps) {
  const preset = useSlidePreset("bottom", true);
  return (
    <m.div
      role="toolbar"
      aria-label={label}
      {...preset}
      className={mergeClasses(
        "flex h-bar items-center gap-2 rounded-bar bg-inverse ps-4 pe-2 text-body text-on-inverse shadow-(--shadow-overlay)",
        className,
      )}
      {...rest}
    >
      <span className="pe-2 font-medium tabular-nums">{count}</span>
      {children}
      <IconButton
        icon={xGlyph}
        label={clearLabel}
        size="sm"
        className={inverseActionStyles()}
        onClick={onClear}
      />
    </m.div>
  );
}
// The BulkBar (cs-bulkbar): an inverse toolbar with the selection count, its actions and Clear the selection.
