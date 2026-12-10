"use client";

import type { Ref } from "react";

import { Banner } from "@/components/ui/banner";
import {
  circleCheckGlyph,
  circleXGlyph,
  infoGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";

import { stateLine } from "../lib/compliance-state-lines";
import type { ComplianceWords } from "../lib/compliance-words";
import type { CompliancePack } from "../schemas/compliance-pack-schema";

const ICONS = {
  info: infoGlyph,
  warning: triangleAlertGlyph,
  success: circleCheckGlyph,
  critical: circleXGlyph,
} as const;

type ComplianceStateBannerProps = {
  pack: CompliancePack;
  zone: string;
  words: ComplianceWords;
  focusRef: Ref<HTMLDivElement>;
};

export function ComplianceStateBanner({
  pack,
  zone,
  words,
  focusRef,
}: ComplianceStateBannerProps) {
  const { tone, lead, rest } = stateLine(pack, zone, words);
  return (
    <div
      ref={focusRef}
      tabIndex={-1}
      className="rounded-md focus-visible:focus-ring"
    >
      <Banner
        tone={tone}
        icon={ICONS[tone]}
        role={tone === "critical" ? "alert" : undefined}
      >
        {lead ? <strong className="font-semibold">{lead}</strong> : null} {rest}
      </Banner>
    </div>
  );
}
// G3's state banner (G3 §8): waiting, draft, rejected, sent, expired, generating or failed; it takes focus after a send or a decision.
