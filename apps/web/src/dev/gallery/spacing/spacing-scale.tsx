import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";

const STEPS = [
  { step: "1", value: "4", bar: "w-4" },
  { step: "2", value: "8", bar: "w-8" },
  { step: "3", value: "12", bar: "w-12" },
  { step: "4", value: "16", bar: "w-(--doc-spacing-bar-4)" },
  { step: "6", value: "24", bar: "w-(--doc-spacing-bar-6)" },
  { step: "8", value: "32", bar: "w-(--doc-spacing-bar-8)" },
  { step: "12", value: "48", bar: "w-(--doc-spacing-bar-12)" },
] as const;

export async function SpacingScale() {
  const t = await getTranslations("gallery.spacing-shape-and-layout.spacing");
  return (
    <Card padding="none" className="py-2">
      {STEPS.map(({ step, value, bar }) => {
        const name = `space-${step}`;
        return (
          <div
            key={step}
            className="grid h-(--doc-spacing-row-height) grid-cols-[var(--doc-spacing-col-name)_var(--doc-spacing-col-bar)_var(--doc-spacing-col-value)_minmax(0,1fr)] items-center gap-4 px-(--doc-spacing-row-inline)"
          >
            <span className="font-mono text-code text-text-muted">{name}</span>
            <span
              className={`block h-(--doc-spacing-bar-height) rounded-(--radius-legend-swatch) bg-(--doc-spacing-forest) ${bar}`}
            />
            <span className="font-mono text-code">{value}</span>
            <span className="text-(length:--doc-spacing-label-size)">
              {t(step)}
            </span>
          </div>
        );
      })}
      <p className="px-(--doc-spacing-row-inline) pt-1 pb-2 text-meta text-text-muted">
        {t("note")}
      </p>
    </Card>
  );
}
// The Spacing section of the board: the seven steps of the 4 px grid, each with its bar at four times its size and its use.
