import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";

const ROW =
  "grid grid-cols-[var(--doc-type-col-style)_minmax(0,1fr)_var(--doc-type-col-size)_var(--doc-type-col-weight)_var(--doc-type-col-use)] items-center gap-x-4 px-(--doc-type-row-inline) py-(--doc-type-row-block)";

const STYLES = {
  "page-title": "text-page-title",
  "section-heading": "text-section-heading",
  "card-heading": "text-card-heading",
  body: "text-body",
  "body-mobile": "text-body-mobile",
  label: "text-label tracking-label",
  meta: "text-meta text-text-muted",
  "figure-lg": "text-figure-lg tabular-nums",
  figure: "text-figure tabular-nums",
  reading: "text-reading tabular-nums",
  code: "font-mono text-code",
} as const;

const HEAD = ["style", "sample", "size", "weight", "use"] as const;

export async function TypeScale() {
  const t = await getTranslations("gallery.type.scale");
  return (
    <Card padding="none" className="overflow-hidden">
      <div
        className={`${ROW} border-b border-border bg-surface-2 text-label text-text-muted`}
      >
        {HEAD.map((column) => (
          <span key={column}>{t(`head.${column}`)}</span>
        ))}
      </div>
      {Object.entries(STYLES).map(([style, sample]) => (
        <div
          key={style}
          className={`${ROW} border-b border-border last:border-b-0`}
        >
          <span className="font-mono text-code text-text-muted">{style}</span>
          <span className={sample}>
            {t.rich(`rows.${style}.sample`, {
              unit: (chunks) => (
                <span className="text-(length:--text-body-mobile) font-medium text-text-muted">
                  {chunks}
                </span>
              ),
            })}
          </span>
          <span className="font-mono text-code">{t(`rows.${style}.size`)}</span>
          <span className="font-mono text-code">
            {t(`rows.${style}.weight`)}
          </span>
          <span className="text-secondary text-text-muted">
            {t(`rows.${style}.use`)}
          </span>
        </div>
      ))}
    </Card>
  );
}
// The Type board's scale table: each style's name, sample, size and line, weight and use.
