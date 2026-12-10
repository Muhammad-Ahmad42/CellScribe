"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

import type { CountView } from "@/lib/counts";

export type FrameCountName = "approvals" | "unread";

type FrameCounts = Readonly<Record<FrameCountName, CountView>>;
type ReportCount = (name: FrameCountName, view: CountView) => void;

export const PENDING_COUNT: CountView = { kind: "pending" };

const INITIAL: FrameCounts = {
  approvals: PENDING_COUNT,
  unread: PENDING_COUNT,
};

interface FrameCountsValue {
  counts: FrameCounts;
  report: ReportCount;
}

const FrameCountsContext = createContext<FrameCountsValue | null>(null);

export function sameCount(a: CountView, b: CountView): boolean {
  if (a.kind !== b.kind) return false;
  return a.kind !== "some" || (b.kind === "some" && a.count === b.count);
}

export function FrameCountsProvider({ children }: { children: ReactNode }) {
  const [counts, setCounts] = useState<FrameCounts>(INITIAL);
  const report = useCallback<ReportCount>((name, view) => {
    setCounts((current) =>
      sameCount(current[name], view) ? current : { ...current, [name]: view },
    );
  }, []);
  const value = useMemo(() => ({ counts, report }), [counts, report]);
  return <FrameCountsContext value={value}>{children}</FrameCountsContext>;
}

export function useFrameCount(name: FrameCountName): CountView {
  return useContext(FrameCountsContext)?.counts[name] ?? PENDING_COUNT;
}

const ignore: ReportCount = () => undefined;

export function useReportFrameCount(): ReportCount {
  return useContext(FrameCountsContext)?.report ?? ignore;
}
// The frame's counts (C1 §6): the features fill them and the rail, bell and live region read them, as kit parts never import a feature.
