"use client";

import { m } from "motion/react";
import { Dialog as RadixDialog } from "radix-ui";
import { useId, type ReactNode } from "react";

import { IconButton } from "@/components/ui/icon-button";
import { xGlyph } from "@/components/ui/icons";
import { tv } from "@/lib/styling/variants";

import { FootSheetMark } from "./foot-sheet-mark";
import { ModalFrame, type ModalFrameProps } from "./modal-frame";
import { useSlidePreset } from "./overlay-motion";

const sheet = tv({
  slots: {
    panel: "absolute flex flex-col gap-menu-stack glass text-text outline-none",
    head: "flex h-sheet-head shrink-0 items-center justify-between ps-3",
    title: "text-dialog-title",
    body: "-m-1 flex min-h-0 flex-1 flex-col gap-menu-stack overflow-y-auto p-1",
  },
  variants: {
    side: {
      start: {
        panel:
          "inset-y-0 start-0 w-(--container-rail) max-w-full rounded-e-lg border-y-0 border-s-0 p-3",
      },
      bottom: {
        panel:
          "inset-x-0 bottom-0 max-h-[calc(100dvh-var(--spacing-topbar-phone))] rounded-t-sheet border-x-0 border-b-0 px-3 pt-2 pb-[calc(var(--spacing-4)+env(safe-area-inset-bottom))]",
      },
    },
    heading: {
      row: {},
      label: {
        head: "h-auto ps-1 pt-2 pb-1",
        title: "text-label text-text-muted",
      },
    },
  },
  defaultVariants: { side: "bottom", heading: "row" },
});

type SheetProps = Omit<ModalFrameProps, "children"> & {
  title: string;
  label?: string;
  side?: "start" | "bottom";
  heading?: "row" | "label";
  closeLabel?: string;
  inline?: boolean;
  onOpenAutoFocus?: (event: Event) => void;
  children: ReactNode;
};

export function Sheet({
  title,
  label,
  side = "bottom",
  heading,
  closeLabel,
  inline,
  onOpenAutoFocus,
  children,
  ...frame
}: SheetProps) {
  const slots = sheet({ side, heading });
  const preset = useSlidePreset(side);
  const titleId = useId();
  const content = (
    <>
      {side === "bottom" ? (
        <span
          aria-hidden="true"
          className="mb-2 h-sheet-handle-h w-sheet-handle shrink-0 self-center rounded-full bg-border-control"
        />
      ) : null}
      <div className={slots.head()}>
        <RadixDialog.Title
          className={slots.title()}
          {...(inline ? { id: titleId } : {})}
        >
          {title}
        </RadixDialog.Title>
        {closeLabel ? (
          <RadixDialog.Close asChild>
            <IconButton icon={xGlyph} label={closeLabel} size="sm" />
          </RadixDialog.Close>
        ) : null}
      </div>
      <div className={slots.body()}>{children}</div>
    </>
  );
  if (inline) {
    return (
      <RadixDialog.Root open modal={false}>
        <div role="dialog" aria-labelledby={titleId} className={slots.panel()}>
          {content}
        </div>
      </RadixDialog.Root>
    );
  }
  return (
    <ModalFrame {...frame}>
      <RadixDialog.Content
        asChild
        forceMount
        aria-describedby={undefined}
        aria-modal="true"
        {...(label
          ? { "aria-label": label, "aria-labelledby": undefined }
          : {})}
        onOpenAutoFocus={onOpenAutoFocus}
      >
        <m.div {...preset} className={slots.panel()}>
          {side === "bottom" ? <FootSheetMark /> : null}
          {content}
        </m.div>
      </RadixDialog.Content>
    </ModalFrame>
  );
}
// The Sheet (Navigation, Glass boards): glass from the inline start or the foot, modal, named by its title or a label; inline in place.
