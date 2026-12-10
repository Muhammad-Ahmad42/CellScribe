import type { ComponentProps, ReactNode } from "react";

import { Banner } from "@/components/ui/banner";
import { clockGlyph } from "@/components/ui/icons";

type StaleBannerProps = Omit<
  ComponentProps<typeof Banner>,
  "icon" | "tone" | "compact" | "children"
> & {
  lead: string;
  children: ReactNode;
};

export function StaleBanner({ lead, children, ...rest }: StaleBannerProps) {
  return (
    <Banner tone="warning" icon={clockGlyph} {...rest}>
      <strong className="font-semibold">{lead}</strong> {children}
    </Banner>
  );
}
// The StaleBanner: a warning banner with a bold lead-in saying the data is late.
