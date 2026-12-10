import { getTranslations } from "next-intl/server";

import { DocFrame } from "../doc-frame";
import { DocSection } from "../doc-section";
import { ElevationSamples } from "../spacing/elevation-samples";
import { FixedSizes } from "../spacing/fixed-sizes";
import { LayoutByWidth } from "../spacing/layout-by-width";
import { MotionDurations } from "../spacing/motion-durations";
import { RadiusSamples } from "../spacing/radius-samples";
import { SpacingScale } from "../spacing/spacing-scale";
import { TouchTargets } from "../spacing/touch-targets";

export async function SpacingShapeAndLayoutBoard() {
  const t = await getTranslations("gallery.spacing-shape-and-layout");
  return (
    <DocFrame board="spacing-shape-and-layout">
      <div className="grid grid-cols-2 gap-6">
        <DocSection title={t("spacing.title")}>
          <SpacingScale />
        </DocSection>
        <div className="flex min-w-0 flex-col gap-6">
          <DocSection title={t("radius.title")}>
            <RadiusSamples />
          </DocSection>
          <DocSection title={t("touch.title")}>
            <TouchTargets />
          </DocSection>
        </div>
      </div>
      <DocSection title={t("layout.title")}>
        <LayoutByWidth />
      </DocSection>
      <div className="grid grid-cols-3 gap-6">
        <DocSection title={t("elevation.title")}>
          <ElevationSamples />
        </DocSection>
        <DocSection title={t("motion.title")}>
          <MotionDurations />
        </DocSection>
        <DocSection title={t("fixed.title")}>
          <FixedSizes />
        </DocSection>
      </div>
    </DocFrame>
  );
}
// The spacing shape and layout board of the gallery, redrawn with the kit (05 §14).
