"use client";

import { usePathname } from "next/navigation";
import { useEffect, useEffectEvent, useRef } from "react";

import type { CountView } from "@/lib/counts";

import {
  type FrameCountName,
  PENDING_COUNT,
  useReportFrameCount,
} from "./frame-counts";

export function useFeedFrameCount(
  name: FrameCountName,
  view: CountView,
  retry: () => void,
) {
  const report = useReportFrameCount();
  const pathname = usePathname();
  const seen = useRef(pathname);
  const failed = view.kind === "error";
  const again = useEffectEvent(() => retry());
  useEffect(() => report(name, view), [report, name, view]);
  useEffect(() => () => report(name, PENDING_COUNT), [report, name]);
  useEffect(() => {
    if (seen.current === pathname) return;
    seen.current = pathname;
    if (failed) again();
  }, [pathname, failed]);
}
// Puts one feature's count into the frame, and fetches a failed count again when the page changes (C1 §8).
