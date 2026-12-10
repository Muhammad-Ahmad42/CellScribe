"use client";

import { circleCheckGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import type { ChecklistWords } from "../lib/setup-checklist-words";
import { PageBanner } from "./page-banner";

type SetupReadyBannerProps = { workspace: string; words: ChecklistWords };

export function SetupReadyBanner({ workspace, words }: SetupReadyBannerProps) {
  return (
    <PageBanner
      tone="success"
      icon={circleCheckGlyph}
      role="status"
      lead={fillTemplate(words.readyLead, { workspace })}
    >
      {words.ready}
    </PageBanner>
  );
}
// The banner B3's new workspace opens with (B5 §8): it is ready, and the required steps come first.
