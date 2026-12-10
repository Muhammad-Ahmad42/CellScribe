import { getTranslations } from "next-intl/server";

import { doc } from "../doc-styles";

const LEVELS = [
  { key: "card", shadow: "shadow-(--shadow-card)" },
  { key: "raised", shadow: "shadow-(--shadow-raised)" },
  { key: "overlay", shadow: "shadow-(--shadow-overlay)" },
] as const;

export async function ElevationSamples() {
  const t = await getTranslations("gallery.spacing-shape-and-layout.elevation");
  return (
    <div className="relative grid h-(--doc-spacing-stage-height) grid-cols-3 items-center gap-4 overflow-hidden rounded-lg border border-border bg-bg px-(--doc-spacing-row-inline)">
      {LEVELS.map(({ key, shadow }) => {
        const name = `shadow-${key}`;
        return (
          <div
            key={key}
            className="flex flex-col gap-(--doc-spacing-elevation-gap)"
          >
            <div
              className={`h-(--doc-spacing-elevation-box) rounded-lg border border-border bg-surface-1 ${shadow}`}
            />
            <span className="font-mono text-code">{name}</span>
            <span className={doc.note}>{t(key)}</span>
          </div>
        );
      })}
    </div>
  );
}
// The Elevation section of the board: three boxes with the card, raised and overlay shadows.
