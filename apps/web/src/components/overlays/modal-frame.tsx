"use client";

import { AnimatePresence } from "motion/react";
import { Dialog as RadixDialog } from "radix-ui";
import type { ReactNode } from "react";

import { Scrim } from "./scrim";
import { useOpenState, type OpenStateProps } from "./use-open-state";

export type ModalFrameProps = OpenStateProps & {
  trigger?: ReactNode;
  children: ReactNode;
};

export function ModalFrame({ trigger, children, ...state }: ModalFrameProps) {
  const [open, setOpen] = useOpenState(state);
  return (
    <RadixDialog.Root open={open} onOpenChange={setOpen}>
      {trigger ? (
        <RadixDialog.Trigger asChild>{trigger}</RadixDialog.Trigger>
      ) : null}
      <RadixDialog.Portal forceMount>
        <AnimatePresence>
          {open ? (
            <div
              key="modal"
              data-glass-overlay="modal"
              className="fixed inset-0 z-(--z-dialog)"
            >
              <RadixDialog.Overlay asChild forceMount>
                <Scrim />
              </RadixDialog.Overlay>
              {children}
            </div>
          ) : null}
        </AnimatePresence>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
// The modal layer shared by Dialog, Drawer and Sheet: Radix Dialog's root, trigger and portal, the scrim, and Motion's exit.
