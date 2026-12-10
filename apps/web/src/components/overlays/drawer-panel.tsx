"use client";

import { useId, type ComponentProps, type ReactNode } from "react";

import { tv } from "@/lib/styling/variants";

import { DialogHead, type DialogHeadTone } from "./dialog-head";

const drawer = tv({
  slots: {
    root: "flex flex-col gap-card-loose rounded-s-lg glass px-drawer-pad pt-drawer-pad pb-4 text-text outline-none",
    body: "-m-1 flex min-h-0 flex-1 flex-col gap-card-loose overflow-y-auto p-1",
    foot: "flex flex-wrap gap-2",
  },
});

export type DrawerPanelProps = Omit<ComponentProps<"div">, "title"> & {
  title: ReactNode;
  description?: ReactNode;
  closeLabel: string;
  heading?: Extract<DialogHeadTone, "dialog" | "drawer">;
  footer?: ReactNode;
  detached?: boolean;
};

export function DrawerPanel({
  title,
  description,
  closeLabel,
  heading = "drawer",
  footer,
  detached,
  className,
  children,
  ...rest
}: DrawerPanelProps) {
  const id = useId();
  const ids = { titleId: `${id}-title`, descriptionId: `${id}-description` };
  const slots = drawer();
  const own = detached
    ? {
        role: "dialog",
        "aria-labelledby": ids.titleId,
        "aria-describedby": description ? ids.descriptionId : undefined,
      }
    : {};
  return (
    <div {...own} className={slots.root({ className })} {...rest}>
      <DialogHead
        title={title}
        description={description}
        closeLabel={closeLabel}
        tone={heading}
        detached={detached ? ids : undefined}
      />
      <div className={slots.body()}>{children}</div>
      {footer ? <div className={slots.foot()}>{footer}</div> : null}
    </div>
  );
}
// The drawer's surface (cs-drawer): glass rounded on the start side, its head, a scrolling body and a foot; drawn detached outside Radix.
