"use client";

import { useEffect, useRef, useState } from "react";

import {
  justScored,
  newLaunches,
  stoppedWhileFlying,
  type Ghost,
} from "../lib/shot-diff";
import type { Box } from "../lib/shot-path";
import type { UploadRow } from "../store/upload-rows";

export function useShots(rows: readonly UploadRow[], box: Box | null) {
  const pending = useRef<number | null>(null);
  const seen = useRef<readonly UploadRow[]>([]);
  const [xs, setXs] = useState<Record<string, number>>({});
  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  const [scored, setScored] = useState<string[]>([]);
  const width = box?.width ?? 0;
  useEffect(() => {
    const before = seen.current;
    seen.current = rows;
    const fresh = newLaunches(rows, xs, pending.current, width);
    if (Object.keys(fresh).length > 0 && width > 0) {
      pending.current = null;
      setXs((now) => ({ ...now, ...fresh }));
    }
    const done = justScored(before, rows);
    if (done.length > 0) setScored((now) => [...now, ...done].slice(-3));
    const gone = stoppedWhileFlying(before, rows, xs);
    if (gone.length > 0) setGhosts((now) => [...now, ...gone]);
  }, [rows, xs, width]);
  return {
    xs,
    ghosts,
    scored,
    expect: (x: number) => {
      pending.current = x;
    },
    land: (key: string, x: number) => setXs((now) => ({ ...now, [key]: x })),
    clearGhost: (key: string) =>
      setGhosts((now) => now.filter((ghost) => ghost.key !== key)),
    clearScore: (key: string) =>
      setScored((now) => now.filter((each) => each !== key)),
  };
}
// Where each file's ball is launched from, which files just scored, and the balls of files stopped while flying.
