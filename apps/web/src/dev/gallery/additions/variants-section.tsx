import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { clockGlyph } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { Timeline } from "@/components/ui/timeline";
import { TimelineStep } from "@/components/ui/timeline-step";

import { doc } from "../doc-styles";
import { VariantsDemo } from "./variants-demo";

const WORDS = [
  "dropTitle",
  "choose",
  "dropHint",
  "trendTitle",
  "trendLabel",
  "line",
  "band",
  "caption",
  "day",
  "value",
  "period",
  "days",
  "hours",
] as const;

export async function VariantsSection() {
  const t = await getTranslations("gallery.additions.variants");
  const words = Object.fromEntries(WORDS.map((key) => [key, t(key)]));
  return (
    <div className="grid grid-cols-2 gap-6">
      <Card className="flex flex-col gap-3">
        <h3 className={doc.h3}>{t("touchTitle")}</h3>
        <Input
          aria-label={t("password")}
          type="password"
          touch
          reveal={{ showLabel: t("show"), hideLabel: t("hide") }}
        />
        <Button kind="primary" size="lg" touch block>
          {t("signIn")}
        </Button>
        <Button touch block>
          {t("company")}
        </Button>
      </Card>
      <Card asChild clickable className="flex flex-col gap-3 no-underline">
        <a href="#clickable-card">
          <h3 className={doc.h3}>{t("cardTitle")}</h3>
          <p className="text-secondary">{t("cardBody")}</p>
        </a>
      </Card>
      <Card className="flex flex-col gap-3">
        <h3 className={doc.h3}>{t("stoppedTitle")}</h3>
        <Timeline aria-label={t("stoppedLabel")}>
          <TimelineStep state="stopped" stateLabel={t("stopped")}>
            {t("rejected")}
          </TimelineStep>
          <TimelineStep
            state="stopped"
            stateLabel={t("stopped")}
            icon={clockGlyph}
          >
            {t("expired")}
          </TimelineStep>
        </Timeline>
      </Card>
      <VariantsDemo words={words as Record<(typeof WORDS)[number], string>} />
    </div>
  );
}
// The additions page's variants: touch Button and Input, clickable Card, stopped step, drag-over Dropzone, period switch.
