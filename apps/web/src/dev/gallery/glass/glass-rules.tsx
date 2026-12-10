import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { circleCheckGlyph, circleXGlyph } from "@/components/ui/icons";

import { doc } from "../doc-styles";

const LISTS = {
  use: {
    items: ["dialogs", "drawers", "menus", "sheets", "bar"],
    mark: circleCheckGlyph,
    tone: "text-success",
  },
  never: {
    items: ["image", "long", "stacked", "status", "glows"],
    mark: circleXGlyph,
    tone: "text-critical",
  },
} as const;

type GlassRulesProps = { list: keyof typeof LISTS };

export async function GlassRules({ list }: GlassRulesProps) {
  const t = await getTranslations(`gallery.glass.${list}.items`);
  const { items, mark, tone } = LISTS[list];
  return (
    <Card className="flex flex-col gap-3 px-(--doc-glass-card-inline) py-4">
      {items.map((item) => (
        <p key={item} className={doc.rule}>
          <Icon glyph={mark} className={`${doc.ruleMark} ${tone}`} />
          <span>{t(item)}</span>
        </p>
      ))}
    </Card>
  );
}
// The Glass board's two rule cards: where glass belongs, each with a green check, and where it never goes, each with a red cross.
