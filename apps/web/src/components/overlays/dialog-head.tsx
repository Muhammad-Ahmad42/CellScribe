"use client";

import { Dialog as RadixDialog } from "radix-ui";
import type { ComponentType, ReactNode } from "react";

import { IconButton } from "@/components/ui/icon-button";
import { xGlyph } from "@/components/ui/icons";
import { tv } from "@/lib/styling/variants";

const head = tv({
  slots: {
    row: "flex items-start justify-between gap-3",
    group: "flex min-w-0 flex-col gap-1",
    title: "text-dialog-title text-text",
    line: "text-secondary text-text-muted",
  },
  variants: {
    tone: {
      dialog: {},
      alert: { group: "gap-stack-tight" },
      drawer: {
        row: "gap-2",
        group: "gap-stack-text",
        title: "text-card-heading",
        line: "text-meta",
      },
      bar: { row: "min-w-0 flex-1", group: "gap-0", line: "text-meta" },
    },
  },
  defaultVariants: { tone: "dialog" },
});

const CLOSE = "-me-2 -mt-1 shrink-0";

export type DialogHeadTone = "dialog" | "alert" | "drawer" | "bar";

export type DetachedIds = { titleId: string; descriptionId: string };

type DialogHeadProps = {
  title: ReactNode;
  description?: ReactNode;
  closeLabel?: string;
  tone?: DialogHeadTone;
  detached?: DetachedIds;
};

type RadixPart = ComponentType<{ asChild?: boolean; children?: ReactNode }>;

const bind = (Part: RadixPart, node: ReactNode, bound: boolean) =>
  node && bound ? <Part asChild>{node}</Part> : node;

const idOf = (id: string | undefined) => (id ? { id } : {});

export function DialogHead({
  title,
  description,
  closeLabel,
  tone,
  detached,
}: DialogHeadProps) {
  const slots = head({ tone });
  const bound = !detached;
  const heading = (
    <h2 className={slots.title()} {...idOf(detached?.titleId)}>
      {title}
    </h2>
  );
  const line = description ? (
    <div className={slots.line()} {...idOf(detached?.descriptionId)}>
      {description}
    </div>
  ) : null;
  const close = closeLabel ? (
    <IconButton icon={xGlyph} label={closeLabel} size="sm" className={CLOSE} />
  ) : null;
  return (
    <div className={slots.row()}>
      <div className={slots.group()}>
        {bind(RadixDialog.Title, heading, bound)}
        {bind(RadixDialog.Description, line, bound)}
      </div>
      {bind(RadixDialog.Close, close, bound)}
    </div>
  );
}
// The head of a dialog or drawer (cs-dialog-title): the title, its Mist line and the small close button; drawn without Radix when detached.
