import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

import { doc } from "../doc-styles";

const KINDS = ["primary", "secondary", "tertiary", "danger"] as const;
const COLUMNS = [
  "default",
  "hover",
  "focus",
  "pressed",
  "disabled",
  "loading",
] as const;
const GRID =
  "grid grid-cols-[var(--doc-buttons-col-label)_repeat(6,minmax(0,1fr))] items-center gap-x-4";

export async function ButtonStates() {
  const t = await getTranslations("gallery.buttons.states");
  return (
    <Card className="p-6">
      <div className={GRID}>
        <span />
        {COLUMNS.map((column) => (
          <span key={column} className={doc.note}>
            {t(`columns.${column}`)}
          </span>
        ))}
      </div>
      {KINDS.map((kind, index) => (
        <div
          key={kind}
          className={`${GRID} h-(--doc-buttons-row-height) ${index < 3 ? "border-b border-border" : ""} ${index === 0 ? "mt-2" : ""}`}
        >
          <div className="flex flex-col">
            <span className={doc.h3}>{t(`kinds.${kind}.name`)}</span>
            <span className={doc.note}>{t(`kinds.${kind}.note`)}</span>
          </div>
          <span>
            <Button kind={kind}>{t(`kinds.${kind}.label`)}</Button>
          </span>
          <span>
            <Button kind={kind} data-demo="hover">
              {t(`kinds.${kind}.label`)}
            </Button>
          </span>
          <span>
            <Button kind={kind} data-demo="focus">
              {t(`kinds.${kind}.label`)}
            </Button>
          </span>
          <span>
            <Button kind={kind} data-demo="pressed">
              {t(`kinds.${kind}.label`)}
            </Button>
          </span>
          <span>
            <Button kind={kind} disabled>
              {t(`kinds.${kind}.label`)}
            </Button>
          </span>
          <span>
            <Button kind={kind} loading>
              {t(`kinds.${kind}.busy`)}
            </Button>
          </span>
        </div>
      ))}
    </Card>
  );
}
// The Buttons board's matrix: four kinds across default, hover, focus, pressed, disabled and loading.
