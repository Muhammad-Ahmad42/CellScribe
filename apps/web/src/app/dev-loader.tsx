"use client";

import dynamic from "next/dynamic";

const Toolbar =
  process.env.NEXT_PUBLIC_CELLSCRIBE_DATA_SOURCE === "live"
    ? null
    : dynamic(() =>
        import("@/dev/toolbar").then((toolbar) => toolbar.startToolbar()),
      );

export function DevLoader({ words }: { words: unknown }) {
  return Toolbar ? <Toolbar words={words} /> : null;
}
// The development loader (06 §13, L3): a folded condition keeps the toolbar out of a live build; it restores before stores load.
