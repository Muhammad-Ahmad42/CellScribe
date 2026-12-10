"use client";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { useCutText } from "@/components/overlays/use-cut-text";

type ExpiredPageRowProps = {
  label: string;
  title: string | null;
  address: string;
};

export function ExpiredPageRow({ label, title, address }: ExpiredPageRowProps) {
  const { text, tip } = useCutText();
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-md bg-surface-2 px-3 py-3 text-start">
      <span className="text-label text-text-muted">{label}</span>
      {title ? <span className="text-body text-text">{title}</span> : null}
      <DeferredTooltip content={address} describes={false} {...tip}>
        <span
          ref={text}
          className="block truncate text-secondary text-text-muted"
        >
          {address}
        </span>
      </DeferredTooltip>
    </div>
  );
}
// A6's page row (A6 §4): "Page you were on", its title when the address matches a page, and the address cut to one line with a tooltip.
