"use client";

import type { ButtonHTMLAttributes } from "react";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { useCutText } from "@/components/overlays/use-cut-text";
import { Icon } from "@/components/ui/icon";
import { chevronsUpDownGlyph } from "@/components/ui/icons";
import { TOUCH_TARGET } from "@/components/ui/touch-target";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { tv, type VariantProps } from "@/lib/styling/variants";

const workspaceButton = tv({
  slots: {
    root: `${TOUCH_TARGET} relative inline-flex h-ws min-w-0 items-center gap-2 rounded-full border border-control-edge bg-control-fill ps-1 pe-ws-end text-control text-text focus-visible:focus-ring`,
    mark: "inline-grid size-ws-mark shrink-0 place-items-center rounded-full bg-tint text-badge text-primary-text",
  },
  variants: {
    size: { md: {}, sm: { root: "h-control-sm", mark: "size-6" } },
    compact: { true: { root: "size-ws-mark border-0 bg-transparent p-0" } },
  },
  compoundSlots: [
    { size: "sm", compact: true, slots: ["root"], class: "size-6" },
  ],
  defaultVariants: { size: "md" },
});

type WorkspaceButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children"
> &
  VariantProps<typeof workspaceButton> & {
    name: string;
    label: string;
    mark?: string;
    chevron?: boolean;
  };

export function WorkspaceButton({
  name,
  label,
  mark,
  size,
  compact,
  chevron = true,
  className,
  ...rest
}: WorkspaceButtonProps) {
  const styles = workspaceButton({ size, compact });
  const { text, tip } = useCutText();
  const button = (
    <button
      type="button"
      aria-haspopup="menu"
      className={styles.root({ className })}
      {...rest}
    >
      <span aria-hidden="true" className={styles.mark()}>
        {mark ?? name.charAt(0).toLocaleUpperCase()}
      </span>
      {compact ? null : (
        <span ref={text} aria-hidden="true" className="min-w-0 truncate">
          {name}
        </span>
      )}
      <VisuallyHidden>{label}</VisuallyHidden>
      {compact || !chevron ? null : (
        <Icon glyph={chevronsUpDownGlyph} className="text-text-muted" />
      )}
    </button>
  );
  if (compact) return button;
  return (
    <DeferredTooltip content={name} describes={false} side="bottom" {...tip}>
      {button}
    </DeferredTooltip>
  );
}
// The workspace button (cs-ws, cs-ws-mark): mark, name and chevrons, its full name in a Tooltip while cut (B58); compact is the mark alone.
