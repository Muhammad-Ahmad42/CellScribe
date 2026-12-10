"use client";

import {
  type ComponentProps,
  createElement,
  useEffect,
  useRef,
  useState,
} from "react";

import { motionWoken, wakeMotion } from "@/lib/motion/motion-gate";
import { pressEnded } from "@/lib/motion/press";

import { matchesState } from "./matches-state";
import type { Tooltip } from "./tooltip";
import { FOCUSABLE, useFocusThroughSwap } from "./use-focus-through-swap";

type TooltipComponent = typeof Tooltip;

let loaded: TooltipComponent | null = null;
let loading: Promise<TooltipComponent> | null = null;

function loadTooltip(): Promise<TooltipComponent> {
  loading ??= motionWoken()
    .then(() => import("./tooltip"))
    .then((module) => (loaded = module.Tooltip));
  return loading;
}

export function preloadTooltip(): Promise<TooltipComponent> {
  wakeMotion();
  return loadTooltip();
}

const canHover = () => window.matchMedia?.("(hover: hover)").matches ?? true;

export function DeferredTooltip(props: ComponentProps<TooltipComponent>) {
  const [ready, setReady] = useState(() => loaded !== null);
  const [open, setOpen] = useState(false);
  const holder = useRef<HTMLSpanElement>(null);
  const focus = useFocusThroughSwap(holder, ready);
  const change = (next: boolean) => {
    setOpen(next);
    props.onOpenChange?.(next);
  };
  const ask = useRef(change);
  useEffect(() => {
    ask.current = change;
  });
  useEffect(() => {
    if (ready) return;
    let live = true;
    void loadTooltip()
      .then(pressEnded)
      .then(() => {
        if (!live) return;
        const trigger =
          holder.current?.querySelector(FOCUSABLE) ??
          holder.current?.firstElementChild;
        setReady(true);
        if (canHover() && matchesState(trigger, ":hover")) ask.current(true);
      });
    return () => {
      live = false;
    };
  }, [ready]);
  return (
    <span ref={holder} className="contents" {...focus}>
      {ready && loaded
        ? createElement(loaded, {
            ...props,
            open: props.open ?? open,
            onOpenChange: change,
          })
        : props.children}
    </span>
  );
}
// The kit Tooltip on demand (P147): the trigger alone until the first interaction; then the Tooltip, open if in use, focus kept.
