import { getTranslations } from "next-intl/server";

import { DocSection } from "../doc-section";
import { AdditionsFrame } from "./additions-frame";
import { AuthSection } from "./auth-section";
import { ChoiceSection } from "./choice-section";
import { DataSection } from "./data-section";
import { DockSection } from "./dock-section";
import { EvidenceSection } from "./evidence-section";
import { FeedbackSection } from "./feedback-section";
import { FrameSection } from "./frame-section";
import { ListSection } from "./list-section";
import { LiveSection } from "./live-section";
import { MenusSection } from "./menus-section";
import { VariantsSection } from "./variants-section";

const SECTIONS = [
  ["evidence", EvidenceSection],
  ["list", ListSection],
  ["choice", ChoiceSection],
  ["menus", MenusSection],
  ["dock", DockSection],
  ["auth", AuthSection],
  ["data", DataSection],
  ["feedback", FeedbackSection],
  ["live", LiveSection],
  ["variants", VariantsSection],
  ["frame", FrameSection],
] as const;

export async function AdditionsPage() {
  const t = await getTranslations("gallery.additions");
  return (
    <AdditionsFrame>
      {SECTIONS.map(([key, Section]) => (
        <DocSection key={key} title={t(`${key}.title`)}>
          <Section />
        </DocSection>
      ))}
    </AdditionsFrame>
  );
}
// The additions page: kit parts on no foundation board, each with its variants and states, plus the live overlays.
