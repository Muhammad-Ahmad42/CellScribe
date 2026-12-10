import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";

const ROWS = ["fill", "backdrop", "edges", "shadow", "radius", "text"] as const;

export async function GlassRecipe() {
  const t = await getTranslations("gallery.glass.recipe.rows");
  return (
    <Card padding="none" className="py-(--doc-glass-recipe-block)">
      {ROWS.map((row) => (
        <div
          key={row}
          className="grid grid-cols-[var(--doc-glass-recipe-col)_minmax(0,1fr)] gap-3 px-(--doc-glass-card-inline) py-2"
        >
          <span className="text-meta font-medium">{t(`${row}.name`)}</span>
          <span className="text-(length:--text-secondary)">
            {t(`${row}.value`)}
          </span>
        </div>
      ))}
    </Card>
  );
}
// The Glass board's Recipe card: fill, backdrop, edges, shadow, radius and text, each beside its value.
