import type { HTMLAttributes, ReactNode } from "react";

import { checkGlyph, minusGlyph } from "@/components/ui/icons";
import { tv } from "@/lib/styling/variants";

import { Icon } from "./icon";

const evidenceRow = tv({
  base: "flex flex-col gap-2 border-t border-border py-3 first:border-t-0 first:pt-1",
});

type EvidenceRowProps = HTMLAttributes<HTMLDivElement> & {
  stance: "for" | "against";
  stanceLabel: string;
  text: ReactNode;
  sources?: ReactNode;
  plain?: boolean;
};

export function EvidenceRow({
  stance,
  stanceLabel,
  text,
  sources,
  plain,
  className,
  ...rest
}: EvidenceRowProps) {
  return (
    <div data-stance={stance} className={evidenceRow({ className })} {...rest}>
      {plain ? (
        <span className="text-body">{text}</span>
      ) : (
        <div className="flex items-start gap-2 text-secondary">
          <Icon
            glyph={stance === "for" ? checkGlyph : minusGlyph}
            label={stanceLabel}
            className={stance === "for" ? "text-success" : "text-text-muted"}
          />
          <span className="min-w-0">{text}</span>
        </div>
      )}
      {sources ? (
        <div className="flex flex-wrap gap-2 pointer-coarse:gap-y-4">
          {sources}
        </div>
      ) : null}
    </div>
  );
}
// The EvidenceRow (ev): one finding for or against the leading cause, ending in its SourceLinks; plain under a column head (D4).
