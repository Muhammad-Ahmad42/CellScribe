"use client";

import { m } from "motion/react";
import { Dialog as RadixDialog } from "radix-ui";
import type { ReactNode } from "react";

import { useMotionPreset } from "@/lib/motion/use-motion-preset";
import { tv } from "@/lib/styling/variants";

import { DialogPanel } from "./dialog-panel";
import { ModalFrame, type ModalFrameProps } from "./modal-frame";

const MotionPanel = m.create(DialogPanel);

const width = tv({
  base: "relative max-h-full w-full overflow-y-auto",
  variants: {
    size: {
      form: "max-w-dialog-form",
      confirm: "max-w-dialog",
      preview: "max-w-dialog-preview",
    },
    phone: { whole: "max-tablet:*:shrink-0", body: "" },
  },
  defaultVariants: { size: "form", phone: "whole" },
});

export type DialogSize = "form" | "confirm" | "preview";

export type DialogProps = Omit<ModalFrameProps, "children"> & {
  title: ReactNode;
  description?: ReactNode;
  closeLabel?: string;
  actions?: ReactNode;
  size?: DialogSize;
  alert?: boolean;
  onOpenAutoFocus?: (event: Event) => void;
  onCloseAutoFocus?: (event: Event) => void;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  keepOnOutside?: boolean;
  phone?: "whole" | "body";
  className?: string;
  children?: ReactNode;
};

const keepOpen = (event: Event) => event.preventDefault();

export function Dialog({
  title,
  description,
  closeLabel,
  actions,
  size,
  alert,
  onOpenAutoFocus,
  onCloseAutoFocus,
  onEscapeKeyDown,
  keepOnOutside,
  phone,
  className,
  children,
  ...frame
}: DialogProps) {
  const preset = useMotionPreset("dialog");
  const unnamed = description ? {} : { "aria-describedby": undefined };
  return (
    <ModalFrame {...frame}>
      <div className="absolute inset-x-0 top-0 grid h-dvh grid-rows-[minmax(0,1fr)] place-items-center p-dialog-viewport">
        <RadixDialog.Content
          asChild
          forceMount
          role={alert ? "alertdialog" : "dialog"}
          onOpenAutoFocus={onOpenAutoFocus}
          onCloseAutoFocus={onCloseAutoFocus}
          onEscapeKeyDown={onEscapeKeyDown}
          onPointerDownOutside={alert || keepOnOutside ? keepOpen : undefined}
          {...unnamed}
        >
          <MotionPanel
            {...preset}
            title={title}
            description={description}
            closeLabel={closeLabel}
            actions={actions}
            alert={alert}
            bodyClassName={phone === "body" ? "-mx-3 px-3" : undefined}
            className={width({ size, phone, className })}
          >
            {children}
          </MotionPanel>
        </RadixDialog.Content>
      </div>
    </ModalFrame>
  );
}
// The Dialog (cs-dialog): its panel over the scrim at 460, 440 or 560 wide (DS2), opened and closed by Radix; a form may hold it open.
