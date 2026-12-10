"use client";

import { m } from "motion/react";
import { useId } from "react";

import { Card } from "@/components/ui/card";
import { useMotionPreset } from "@/lib/motion/use-motion-preset";

import type { SitesImportView } from "../hooks/use-sites-import";
import type { SitesWords } from "../lib/sites-words";
import { SitesImportForm } from "./sites-import-form";
import { SitesImportSummary } from "./sites-import-summary";

type SitesImportPanelProps = {
  words: SitesWords;
  view: SitesImportView;
  onClose: () => void;
};

export function SitesImportPanel({
  words,
  view,
  onClose,
}: SitesImportPanelProps) {
  const titleId = useId();
  const preset = useMotionPreset("menu");
  const { result } = view.state;
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-actions">
      <m.section aria-labelledby={titleId} {...preset}>
        <h2 id={titleId} className="text-card-heading">
          {words.importPanel.title}
        </h2>
        {result ? (
          <SitesImportSummary words={words} result={result} onClose={onClose} />
        ) : (
          <SitesImportForm words={words} view={view} onClose={onClose} />
        )}
      </m.section>
    </Card>
  );
}
// J9's import panel (J9 §4.4, §11): a Card above the table that fades in over the menu duration, holding the form, then the result.
