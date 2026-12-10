import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";

type TypeExamplesProps = {
  group: "numbers" | "labels";
  rows: readonly string[];
  tabular: readonly string[];
};

export async function TypeExamples({
  group,
  rows,
  tabular,
}: TypeExamplesProps) {
  const t = await getTranslations(`gallery.type.${group}.rows`);
  return (
    <Card padding="none">
      {rows.map((row) => (
        <div
          key={row}
          className="grid grid-cols-[minmax(0,1fr)_var(--doc-type-col-example)] items-center gap-4 border-b border-border px-4 py-(--doc-type-row-block) last:border-b-0"
        >
          <span className="text-secondary">{t(`${row}.rule`)}</span>
          <span
            className={`text-end font-medium ${tabular.includes(row) ? "tabular-nums" : ""}`}
          >
            {t.rich(`${row}.example`, {
              br: () => <br />,
              muted: (chunks) => (
                <span className="font-normal text-text-muted">{chunks}</span>
              ),
              note: (chunks) => (
                <span className="text-(length:--text-meta) font-normal text-text-muted">
                  {chunks}
                </span>
              ),
            })}
          </span>
        </div>
      ))}
    </Card>
  );
}
// The Type board's two rule lists, Numbers and Labels: each rule beside its example.
