import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { checkGlyph } from "@/components/ui/icons";

import { doc } from "../doc-styles";

const BOX =
  "grid place-items-center outline-dashed outline-(length:--doc-spacing-outline-width) outline-border-control outline-offset-(--doc-spacing-outline-offset)";

const TARGETS = [
  { size: "24", box: "size-6 rounded-sm", icon: "md" },
  {
    size: "44",
    box: "size-(--doc-spacing-touch-md) rounded-md",
    icon: "lg",
  },
  { size: "48", box: "size-12 rounded-(--radius-control-lg)", icon: "xl" },
] as const;

export async function TouchTargets() {
  const t = await getTranslations("gallery.spacing-shape-and-layout.touch");
  return (
    <Card
      padding="none"
      className="grid grid-cols-3 items-center gap-4 px-(--doc-spacing-row-inline) py-4"
    >
      {TARGETS.map(({ size, box, icon }) => {
        const label = `${size} px`;
        return (
          <div key={size} className="flex items-center gap-3">
            <div className={`${BOX} ${box}`}>
              <Icon glyph={checkGlyph} size={icon} />
            </div>
            <div className="flex flex-col">
              <span className="font-mono text-code">{label}</span>
              <span className={doc.note}>{t(size)}</span>
            </div>
          </div>
        );
      })}
    </Card>
  );
}
// The Touch targets section of the board: the three minimum target sizes drawn as dashed boxes around a tick.
