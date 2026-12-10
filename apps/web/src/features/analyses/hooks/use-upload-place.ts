"use client";

import { tokens } from "@cellscribe/tokens";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

import { entryForPath } from "@/lib/navigation";

import type { PanelChoice } from "../store/uploads-state";

const TABLET = `(min-width: ${tokens.breakpoint.tablet}px)`;

const media = () =>
  typeof window.matchMedia === "function" ? window.matchMedia(TABLET) : null;

function subscribe(listener: () => void) {
  const query = media();
  query?.addEventListener("change", listener);
  return () => query?.removeEventListener("change", listener);
}

const tabletUp = () => media()?.matches ?? true;

export function useUploadPlace(choice: PanelChoice | null) {
  const onUploads = entryForPath(usePathname())?.id === "analyses.uploads";
  const wide = useSyncExternalStore(subscribe, tabletUp, () => true);
  const held = choice !== null && choice.onUploads === onUploads;
  const expanded = held ? choice.expanded : wide && !onUploads;
  return { onUploads, expanded };
}
// Where O11 is and its form (O11 §10, P104): collapsed on E3 or on a phone, expanded elsewhere, unless the person chose here.
