import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";

import { doc } from "../doc-styles";
import { notoSansArabicSample } from "./arabic-sample-font";

const FAMILIES = [
  {
    key: "inter",
    sample:
      "text-(length:--doc-type-display-size) leading-(--doc-type-display-line) font-semibold tracking-(--doc-sample-tracking)",
    lang: undefined,
  },
  {
    key: "mono",
    sample:
      "font-mono text-(length:--doc-type-mono-sample-size) leading-(--doc-type-display-line) font-medium",
    lang: undefined,
  },
  {
    key: "arabic",
    sample: `${notoSansArabicSample.variable} font-[var(--font-face-arabic),var(--font-face-arabic-sample),var(--font-sans)] text-start text-(length:--doc-type-arabic-sample-size) leading-(--doc-type-display-line) font-medium`,
    lang: "ar",
  },
] as const;

export async function TypeFamilies() {
  const t = await getTranslations("gallery.type.families");
  return (
    <div className="grid grid-cols-3 gap-6">
      {FAMILIES.map(({ key, sample, lang }) => (
        <Card
          key={key}
          className="flex min-h-(--doc-type-family-min-height) flex-col gap-3 p-(--doc-type-card-padding)"
        >
          <p className={sample} lang={lang} dir={lang ? "rtl" : undefined}>
            {t(`${key}.sample`)}
          </p>
          <div className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-section-heading">{t(`${key}.name`)}</span>
              <span className={doc.spec}>{t(`${key}.weights`)}</span>
            </div>
            <p className="text-secondary text-text-muted">
              {t.rich(`${key}.use`, {
                num: (chunks) => (
                  <span className="text-text tabular-nums">{chunks}</span>
                ),
              })}
            </p>
          </div>
        </Card>
      ))}
    </div>
  );
}
// The Type board's three family cards: Inter, JetBrains Mono and Noto Sans Arabic, each with its sample and use.
