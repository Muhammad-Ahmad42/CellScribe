"use client";

import { useId, type ComponentProps, type ReactNode } from "react";

import { tv } from "@/lib/styling/variants";

import { DialogHead } from "./dialog-head";

const panel = tv({
  slots: {
    root: "flex flex-col gap-4 rounded-lg glass p-6 text-text outline-none",
    body: "relative -m-1 flex min-h-0 flex-col gap-4 overflow-y-auto p-1",
    actions: "flex justify-end gap-2",
  },
  variants: {
    layout: {
      stack: {},
      bar: { root: "flex-row items-center py-4", actions: "gap-4" },
    },
  },
  defaultVariants: { layout: "stack" },
});

export type DialogPanelProps = Omit<ComponentProps<"section">, "title"> & {
  title: ReactNode;
  description?: ReactNode;
  closeLabel?: string;
  actions?: ReactNode;
  alert?: boolean;
  layout?: "stack" | "bar";
  detached?: boolean;
  bodyClassName?: string;
};

export function DialogPanel({
  title,
  description,
  closeLabel,
  actions,
  alert,
  layout,
  detached,
  bodyClassName,
  className,
  children,
  ...rest
}: DialogPanelProps) {
  const id = useId();
  const ids = { titleId: `${id}-title`, descriptionId: `${id}-description` };
  const slots = panel({ layout });
  const own = detached
    ? {
        role: alert ? "alertdialog" : "dialog",
        "aria-labelledby": ids.titleId,
        "aria-describedby": description ? ids.descriptionId : undefined,
      }
    : {};
  return (
    <section {...own} className={slots.root({ className })} {...rest}>
      <DialogHead
        title={title}
        description={description}
        closeLabel={closeLabel}
        tone={layout === "bar" ? "bar" : alert ? "alert" : "dialog"}
        detached={detached ? ids : undefined}
      />
      {children ? (
        <div className={slots.body({ className: bodyClassName })}>
          {children}
        </div>
      ) : null}
      {actions ? <div className={slots.actions()}>{actions}</div> : null}
    </section>
  );
}
// The dialog's surface (cs-dialog): glass, head, scrolling body and actions, stacked or as a bar; drawn detached outside Radix.
