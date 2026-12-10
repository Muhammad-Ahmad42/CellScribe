import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";

import { doc } from "../doc-styles";

import { ColourGlassSwatch } from "./colour-glass-swatch";

const SWATCH = "h-(--doc-colour-swatch-height)";
const EDGED = "shadow-(--doc-colour-edge-shadow)";

const COLOURS = [
  { key: "night", swatch: `${SWATCH} bg-night ${EDGED}` },
  { key: "graphite", swatch: `${SWATCH} bg-graphite ${EDGED}` },
  { key: "pearl", swatch: `${SWATCH} bg-pearl` },
  { key: "mist", swatch: `${SWATCH} bg-mist` },
  { key: "emerald", swatch: `${SWATCH} bg-emerald` },
  { key: "mint", swatch: `${SWATCH} bg-mint` },
] as const;

const INFO =
  "flex flex-col gap-(--doc-colour-item-gap) px-(--doc-colour-card-inline) pt-(--doc-colour-card-top) pb-(--doc-colour-card-bottom)";

export async function ColourPalette() {
  const t = await getTranslations("gallery.colour.palette.items");
  const info = (key: string) => (
    <div className={INFO}>
      <div className="flex items-baseline justify-between gap-2">
        <span className={doc.h3}>{t(`${key}.name`)}</span>
        <span className={doc.spec}>{t(`${key}.hex`)}</span>
      </div>
      <p className={doc.note}>{t(`${key}.note`)}</p>
      <p className={doc.spec}>{t(`${key}.spec`)}</p>
    </div>
  );
  return (
    <div className="grid grid-cols-7 gap-4">
      {COLOURS.map(({ key, swatch }) => (
        <Card
          key={key}
          padding="none"
          className="flex flex-col overflow-hidden"
        >
          <div className={swatch} />
          {info(key)}
        </Card>
      ))}
      <Card padding="none" className="flex flex-col overflow-hidden">
        <ColourGlassSwatch />
        {info("glass")}
      </Card>
    </div>
  );
}
// The Palette section of the Colour board: the seven swatches, each with its hex, use and contrast.
