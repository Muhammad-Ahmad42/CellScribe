"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

type SendScrollProps = {
  label: string;
  busy: boolean;
  children: ReactNode;
};

export function SendScroll({ label, busy, children }: SendScrollProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = useState(false);
  useEffect(() => {
    const element = scroller.current;
    if (!element || typeof ResizeObserver === "undefined") return undefined;
    const measure = () =>
      setOverflows(element.scrollHeight > element.clientHeight);
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    if (element.firstElementChild) observer.observe(element.firstElementChild);
    measure();
    return () => observer.disconnect();
  }, []);
  return (
    <div
      ref={scroller}
      aria-busy={busy}
      tabIndex={overflows ? 0 : undefined}
      role={overflows ? "region" : undefined}
      aria-label={overflows ? label : undefined}
      className="-m-1 min-h-0 overflow-y-auto p-1 focus-visible:focus-ring"
    >
      <div className="flex flex-col gap-4">{children}</div>
    </div>
  );
}
// O6's scrolling body (O6 §4, §12): between the banners and the actions; while the message overflows it is a focusable, named region.
