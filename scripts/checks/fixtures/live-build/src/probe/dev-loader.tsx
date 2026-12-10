"use client";

import dynamic from "next/dynamic";

const Toolbar =
  process.env.NEXT_PUBLIC_CELLSCRIBE_DATA_SOURCE === "live"
    ? null
    : dynamic(() => import("@/dev/probe-toolbar"));

export function DevLoader() {
  return Toolbar ? <Toolbar /> : null;
}
// The development loader's pattern: a folded condition keeps the toolbar's import out of a live build.
