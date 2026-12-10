"use client";

import { AnimatePresence, m } from "motion/react";
import { Toast as RadixToast } from "radix-ui";
import type { ReactNode } from "react";

import type { Glyph } from "@/components/ui/icons";

import { useSlidePreset } from "./overlay-motion";
import { ToastBar } from "./toast-bar";
import { useOpenState, type OpenStateProps } from "./use-open-state";

const MotionBar = m.create(ToastBar);

export type ToastAction = {
  label: string;
  altText: string;
  onSelect: () => void;
};

type ToastProps = OpenStateProps & {
  tone?: "status" | "alert";
  message: ReactNode;
  icon?: Glyph;
  action?: ToastAction;
  duration?: number;
};

export function Toast({
  tone = "status",
  message,
  icon,
  action,
  duration,
  defaultOpen = true,
  ...state
}: ToastProps) {
  const [open, setOpen] = useOpenState({ defaultOpen, ...state });
  const preset = useSlidePreset("bottom", true);
  const alert = tone === "alert";
  return (
    <AnimatePresence>
      {open ? (
        <RadixToast.Root
          key="toast"
          asChild
          forceMount
          open
          onOpenChange={setOpen}
          type={alert ? "foreground" : "background"}
          duration={duration}
          role={alert ? "alert" : "status"}
        >
          <MotionBar
            {...preset}
            alert={alert}
            message={message}
            icon={icon}
            action={action}
          />
        </RadixToast.Root>
      ) : null}
    </AnimatePresence>
  );
}
// The Toast (cs-toast) on Radix Toast: its bar slides in from the foot and leaves when dismissed or its action is taken.
