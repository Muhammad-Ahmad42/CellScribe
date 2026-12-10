"use client";

import { Toast } from "@/components/overlays/toast";
import { ToastRegion } from "@/components/overlays/toast-region";
import { useToast, useToasts } from "@/lib/toasts";

type ToasterProps = {
  label: string;
  regionLabel: string;
};

const MS = 1000;

export function Toaster({ label, regionLabel }: ToasterProps) {
  const toasts = useToasts();
  const { dismiss } = useToast();
  return (
    <ToastRegion label={label} regionLabel={regionLabel}>
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          tone={toast.tone}
          message={toast.message}
          duration={toast.retryAfter ? toast.retryAfter * MS : undefined}
          onOpenChange={(open) => {
            if (!open) dismiss(toast.id);
          }}
          action={
            toast.action
              ? {
                  label: toast.action.label,
                  altText: toast.action.label,
                  onSelect: toast.action.onAct,
                }
              : undefined
          }
        />
      ))}
    </ToastRegion>
  );
}
// The Toaster: renders the toast store's list in the kit's ToastRegion; labels come as props.
