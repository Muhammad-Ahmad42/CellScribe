"use client";

import { useSpring, useTransform } from "motion/react";
import { useCallback, useEffect, useRef } from "react";

export const chase = (value: number, target: number, rising: boolean) =>
  rising ? Math.min(value, target) : value;

export function useChasedProgress(target: number | null) {
  const goal = useRef(0);
  const rising = useRef(true);
  const spring = useSpring(0, { stiffness: 90, damping: 22 });
  useEffect(() => {
    if (target === null) {
      spring.jump(spring.get());
      return;
    }
    rising.current = target >= goal.current;
    goal.current = target;
    spring.set(target);
  }, [target, spring]);
  const shown = useTransform(() =>
    chase(spring.get(), goal.current, rising.current),
  );
  const reset = useCallback(() => {
    goal.current = 0;
    spring.jump(0);
  }, [spring]);
  return { shown, reset };
}
// A ball's shown progress: a spring that follows the real progress and never runs ahead of it while rising.
