import type { ComponentProps, ReactNode } from "react";

import { Banner } from "@/components/ui/banner";
import { lockGlyph } from "@/components/ui/icons";

type ViewOnlyBannerProps = Omit<
  ComponentProps<typeof Banner>,
  "icon" | "tone" | "compact" | "children"
> & {
  lead: string;
  children: ReactNode;
};

export function ViewOnlyBanner({
  lead,
  children,
  ...rest
}: ViewOnlyBannerProps) {
  return (
    <Banner tone="info" icon={lockGlyph} {...rest}>
      <strong className="font-semibold">{lead}</strong> {children}
    </Banner>
  );
}
// The ViewOnlyBanner: an info banner naming the role needed to act.
