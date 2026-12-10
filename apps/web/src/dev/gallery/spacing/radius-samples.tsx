import { getTranslations } from "next-intl/server";

import { doc } from "../doc-styles";

const SAMPLE =
  "border border-border-strong bg-surface-1 h-(--doc-spacing-radius-box)";

const RADII = [
  { key: "sm", label: "radius-sm · 6", shape: "rounded-sm" },
  { key: "md", label: "radius-md · 10", shape: "rounded-md" },
  { key: "lg", label: "radius-lg · 16", shape: "rounded-lg" },
] as const;

const FULL = "radius-full";

export async function RadiusSamples() {
  const t = await getTranslations("gallery.spacing-shape-and-layout.radius");
  return (
    <div className="grid grid-cols-4 gap-4">
      {RADII.map(({ key, label, shape }) => (
        <div key={key} className="flex flex-col gap-2">
          <div className={`${SAMPLE} ${shape}`} />
          <span className="font-mono text-code">{label}</span>
          <span className={doc.note}>{t(key)}</span>
        </div>
      ))}
      <div className="flex flex-col gap-2">
        <div className="flex h-(--doc-spacing-radius-box) items-center justify-center">
          <div className="h-(--doc-spacing-radius-pill) w-full rounded-full border border-border-strong bg-surface-1" />
        </div>
        <span className="font-mono text-code">{FULL}</span>
        <span className={doc.note}>{t("full")}</span>
      </div>
    </div>
  );
}
// The Radius section of the board: the four radii on empty samples, with where each is used.
