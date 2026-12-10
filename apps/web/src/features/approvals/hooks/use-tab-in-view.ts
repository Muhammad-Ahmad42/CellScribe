"use client";

import { type RefObject, useEffect, useRef } from "react";

import { keepTabInView } from "../lib/keep-tab-in-view";

export function useTabInView(
  tab: string,
  labels: unknown,
): RefObject<HTMLDivElement | null> {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => keepTabInView(root.current), [tab, labels]);
  useEffect(() => {
    let live = true;
    void document.fonts?.ready.then(() => live && keepTabInView(root.current));
    return () => {
      live = false;
    };
  }, []);
  return root;
}
// Keeps E7's selected tab in view on a phone (E7 §10): as it opens, when it changes by press or arrow key, and when the labels grow.
