"use client";

import { createContext, type ReactNode, useState } from "react";

import { createToastStore, type ToastStore } from "@/lib/toasts/toast-store";

export const ToastContext = createContext<ToastStore | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [store] = useState(createToastStore);
  return <ToastContext value={store}>{children}</ToastContext>;
}
// The ToastProvider: one toast store per mount, shared through context from the root.
