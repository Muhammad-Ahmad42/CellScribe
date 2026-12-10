"use client";

import { use } from "react";
import { useStore } from "zustand";

import { ToastContext } from "@/lib/toasts/toast-provider";
import type { ToastItem, ToastStore } from "@/lib/toasts/toast-store";

function useToastStore(): ToastStore {
  const store = use(ToastContext);
  if (!store) throw new Error("ToastProvider is missing");
  return store;
}

export function useToast() {
  const store = useToastStore();
  const show = useStore(store, (state) => state.show);
  const dismiss = useStore(store, (state) => state.dismiss);
  return { show, dismiss };
}

export function useToasts(): readonly ToastItem[] {
  return useStore(useToastStore(), (state) => state.toasts);
}
// The toast hooks: useToast gives show and dismiss, useToasts gives the list the toaster renders.
