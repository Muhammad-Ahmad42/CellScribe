import type { ReactNode } from "react";

type LayoutFrameProps = { className?: string; children: ReactNode };

export function LayoutFrame({ className, children }: LayoutFrameProps) {
  return (
    <div
      className={`relative h-(--doc-spacing-frame-height) overflow-hidden border border-border-strong bg-bg ${className ?? "rounded-(--radius-control-lg)"}`}
    >
      {children}
    </div>
  );
}
// The bordered frame of one layout sketch.
