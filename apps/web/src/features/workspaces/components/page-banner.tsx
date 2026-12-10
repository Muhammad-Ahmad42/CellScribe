import type { ComponentProps, ReactNode } from "react";

import { BannerGround } from "@/components/feedback/banner-ground";
import { Banner } from "@/components/ui/banner";

type PageBannerProps = Pick<
  ComponentProps<typeof Banner>,
  "tone" | "icon" | "role"
> & {
  lead?: string;
  children: ReactNode;
};

const SPACE = " ";

export function PageBanner({ lead, children, ...look }: PageBannerProps) {
  return (
    <BannerGround>
      <Banner {...look}>
        {lead ? (
          <>
            <strong className="font-semibold">{lead}</strong>
            {SPACE}
          </>
        ) : null}
        {children}
      </Banner>
    </BannerGround>
  );
}
// A banner on B5's or B7's page (B5 §8, B7 §8): its lead in bold, on a panel so its text keeps 4.5:1 over the Midnight image (B48).
