"use client";

import { Direction, Toast as RadixToast } from "radix-ui";
import type { ReactNode } from "react";

type ToastRegionProps = {
  label: string;
  regionLabel: string;
  children?: ReactNode;
};

export function ToastRegion({
  label,
  regionLabel,
  children,
}: ToastRegionProps) {
  return (
    <RadixToast.Provider
      label={label}
      swipeDirection={Direction.useDirection() === "rtl" ? "left" : "right"}
    >
      {children}
      <RadixToast.Viewport asChild label={regionLabel}>
        <div className="fixed end-0 bottom-bottombar z-(--z-toast) m-0 flex w-full max-w-dialog flex-col gap-2 p-dialog-viewport outline-none tablet:bottom-0" />
      </RadixToast.Viewport>
    </RadixToast.Provider>
  );
}
// The ToastRegion: Radix Toast's provider and the corner list toasts stack in, above the phone's bottom bar.
