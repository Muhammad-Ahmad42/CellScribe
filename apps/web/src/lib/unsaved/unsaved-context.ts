"use client";

import { createContext, useContext, useEffect, useId } from "react";
import { useStore } from "zustand";

import {
  createUnsavedStore,
  type LeaveReason,
  type UnsavedState,
  type UnsavedStore,
} from "./unsaved-store";

export const UnsavedContext = createContext<UnsavedStore>(createUnsavedStore());

export function useUnsavedState<U>(select: (state: UnsavedState) => U): U {
  return useStore(useContext(UnsavedContext), select);
}

export function useUnsaved(dirty: boolean): void {
  const mark = useUnsavedState((state) => state.mark);
  const id = useId();
  useEffect(() => {
    mark(id, dirty);
    return () => mark(id, false);
  }, [mark, id, dirty]);
}

export function useConfirmLeave(): (reason: LeaveReason) => Promise<boolean> {
  return useUnsavedState((state) => state.ask);
}
// The guard's hooks (06 §10): a form says it holds input; an action that would lose it asks first and waits for the answer.
