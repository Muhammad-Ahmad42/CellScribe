"use client";

import dynamic from "next/dynamic";
import { type ComponentProps, useEffect, useState } from "react";

import { wakeMotion } from "@/lib/motion/motion-gate";
import { useToasts } from "@/lib/toasts";

import type { Toaster } from "./toaster";

const LazyToaster = dynamic(
  () => import("./toaster").then((module) => module.Toaster),
  { ssr: false },
);

export function ToasterHost(props: ComponentProps<typeof Toaster>) {
  const waiting = useToasts().length > 0;
  const [needed, setNeeded] = useState(false);
  if (waiting && !needed) setNeeded(true);
  useEffect(() => {
    if (needed) wakeMotion();
  }, [needed]);
  return needed ? <LazyToaster {...props} /> : null;
}
// Loads the Toaster with the first toast and keeps it after (P147), waking Motion so a toast that comes unasked still slides in.
