"use client";

import { BannerGround } from "@/components/feedback/banner-ground";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { octagonAlertGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import type { AuditChainView } from "../hooks/use-audit-chain";
import type { AuditWords } from "../lib/audit-words";

type AuditChainBannerProps = {
  chain: AuditChainView;
  words: AuditWords;
  onShow: (seq: number) => void;
};

export function AuditChainBanner({
  chain,
  words,
  onShow,
}: AuditChainBannerProps) {
  const check = chain.chain?.last_check;
  const seq = check?.result === "broken" ? check.broken_at_seq : null;
  if (seq === null || seq === undefined) return null;
  const values = { seq };
  return (
    <BannerGround>
      <Banner
        tone="critical"
        icon={octagonAlertGlyph}
        role={chain.arrived === "broken" ? "alert" : undefined}
      >
        <span className="flex flex-col items-start gap-2">
          <span>
            <strong className="font-semibold">
              {fillTemplate(words.banner.lead, values)}
            </strong>{" "}
            {words.banner.body}
          </span>
          <Button kind="tertiary" size="sm" onClick={() => onShow(seq)}>
            {fillTemplate(words.banner.show, values)}
          </Button>
        </span>
      </Banner>
    </BannerGround>
  );
}
// J14's broken-chain banner (J14 §8, P83): critical, naming the first broken event, an alert only when the result arrives on the page.
