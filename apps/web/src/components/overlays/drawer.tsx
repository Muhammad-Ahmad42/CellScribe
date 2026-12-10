"use client";

import { m } from "motion/react";
import { Dialog as RadixDialog } from "radix-ui";
import type { ReactNode } from "react";

import { mergeClasses } from "@/lib/styling/variants";

import type { DialogHeadTone } from "./dialog-head";
import { DrawerPanel } from "./drawer-panel";
import { ModalFrame, type ModalFrameProps } from "./modal-frame";
import { useSlidePreset } from "./overlay-motion";

const MotionPanel = m.create(DrawerPanel);

type DrawerProps = Omit<ModalFrameProps, "children"> & {
  title: ReactNode;
  description?: ReactNode;
  closeLabel: string;
  heading?: Extract<DialogHeadTone, "dialog" | "drawer">;
  footer?: ReactNode;
  onOpenAutoFocus?: (event: Event) => void;
  className?: string;
  children?: ReactNode;
};

export function Drawer({
  title,
  description,
  closeLabel,
  heading,
  footer,
  onOpenAutoFocus,
  className,
  children,
  ...frame
}: DrawerProps) {
  const preset = useSlidePreset("end");
  const unnamed = description ? {} : { "aria-describedby": undefined };
  return (
    <ModalFrame {...frame}>
      <RadixDialog.Content
        asChild
        forceMount
        onOpenAutoFocus={onOpenAutoFocus}
        {...unnamed}
      >
        <MotionPanel
          {...preset}
          title={title}
          description={description}
          closeLabel={closeLabel}
          heading={heading}
          footer={footer}
          className={mergeClasses(
            "absolute inset-y-0 end-0 w-full max-w-drawer",
            className,
          )}
        >
          {children}
        </MotionPanel>
      </RadixDialog.Content>
    </ModalFrame>
  );
}
// The Drawer (cs-drawer): its panel from the inline end over the scrim, 480 wide, opened, focused and closed by Radix.
