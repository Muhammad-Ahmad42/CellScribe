import { getTranslations } from "next-intl/server";

import { Icon } from "@/components/ui/icon";
import {
  checkGlyph,
  circleCheckGlyph,
  circleXGlyph,
  octagonAlertGlyph,
  statusMinorGlyph,
  statusUnknownGlyph,
  statusWaitingGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import { doc } from "../doc-styles";

const RULES = ["words", "never-good"] as const;

export async function ColourStatus() {
  const t = await getTranslations("gallery.colour.status");
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Pill tone="critical" icon={octagonAlertGlyph}>
          {t("critical")}
        </Pill>
        <Pill tone="warning" icon={triangleAlertGlyph}>
          {t("major")}
        </Pill>
        <Pill tone="neutral" icon={statusMinorGlyph}>
          {t("minor")}
        </Pill>
        <Pill tone="success" icon={circleCheckGlyph}>
          {t("passed")}
        </Pill>
        <Pill tone="critical" icon={circleXGlyph}>
          {t("failed")}
        </Pill>
        <Pill tone="outline" icon={statusUnknownGlyph}>
          {t("unknown")}
        </Pill>
        <Pill tone="neutral" icon={statusWaitingGlyph}>
          {t("waiting")}
        </Pill>
      </div>
      <div className="flex flex-col gap-2 pt-(--doc-colour-rules-top)">
        {RULES.map((rule) => (
          <p key={rule} className={doc.rule}>
            <Icon
              glyph={checkGlyph}
              className={`${doc.ruleMark} text-text-muted`}
            />
            <span>{t(`rules.${rule}`)}</span>
          </p>
        ))}
      </div>
    </>
  );
}
// The Status section of the Colour board: the seven status pills and the two rules behind them.
