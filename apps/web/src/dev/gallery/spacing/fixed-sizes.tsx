import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";

const ROWS = [
  { key: "topbar", value: "56" },
  { key: "rail", value: "240 · 64" },
  { key: "row", value: "48 · 32" },
  { key: "padding", value: "24 · 16" },
  { key: "dialog", value: "440 · 560" },
  { key: "drawer", value: "480" },
] as const;

export async function FixedSizes() {
  const t = await getTranslations("gallery.spacing-shape-and-layout.fixed");
  return (
    <Card
      padding="none"
      className="h-(--doc-spacing-stage-height) py-(--doc-spacing-fixed-pad-block)"
    >
      {ROWS.map(({ key, value }) => (
        <div
          key={key}
          className="flex h-(--doc-spacing-fixed-row) items-center justify-between px-(--doc-spacing-row-inline)"
        >
          <span className="text-(length:--doc-spacing-label-size)">
            {t(key)}
          </span>
          <span className="font-mono text-code">{value}</span>
        </div>
      ))}
    </Card>
  );
}
// The Fixed sizes section of the board: the fixed measures of the shell, rows and overlays.
