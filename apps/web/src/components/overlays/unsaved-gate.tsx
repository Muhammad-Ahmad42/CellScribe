"use client";

import { type ReactNode, useState } from "react";

import { createUnsavedStore, UnsavedContext } from "@/lib/unsaved";

import { UnsavedWatch } from "./unsaved-watch";
import type { UnsavedWords } from "./unsaved-words";

type UnsavedGateProps = { words: UnsavedWords; children: ReactNode };

export function UnsavedGate({ words, children }: UnsavedGateProps) {
  const [store] = useState(createUnsavedStore);
  return (
    <UnsavedContext value={store}>
      {children}
      <UnsavedWatch words={words} />
    </UnsavedContext>
  );
}
// The unsaved-changes guard at the root (06 §10, B57): one store for every form below it.
