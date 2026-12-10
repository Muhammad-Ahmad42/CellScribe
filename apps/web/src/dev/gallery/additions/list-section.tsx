import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { IconTile } from "@/components/ui/icon-tile";
import { activityGlyph, fileTextGlyph, mailGlyph } from "@/components/ui/icons";
import { RankBadge } from "@/components/ui/rank-badge";
import { RuleRow } from "@/components/ui/rule-row";
import { Timeline } from "@/components/ui/timeline";
import { TimelineStep } from "@/components/ui/timeline-step";

import { doc } from "../doc-styles";

const STEPS = ["done", "current", "waiting", "failed"] as const;

export async function ListSection() {
  const t = await getTranslations("gallery.additions.list");
  return (
    <div className="grid grid-cols-2 gap-6">
      <Card className="flex flex-col gap-3">
        <h3 className={doc.h3}>{t("rank.title")}</h3>
        <div className="flex items-center gap-2">
          {[1, 2, 3, 12].map((rank) => (
            <RankBadge key={rank} rank={rank} />
          ))}
        </div>
        <h3 className={doc.h3}>{t("tile.title")}</h3>
        <div className="flex items-center gap-2">
          <IconTile icon={fileTextGlyph} label={t("tile.report")} />
          <IconTile icon={mailGlyph} label={t("tile.mail")} />
          <IconTile icon={activityGlyph} />
        </div>
        <h3 className={doc.h3}>{t("rules.title")}</h3>
        <div>
          <RuleRow item={t("rules.one")} approver={t("rules.oneBy")} />
          <RuleRow item={t("rules.two")} approver={t("rules.twoBy")} />
          <RuleRow item={t("rules.three")} approver={t("rules.threeBy")} />
        </div>
      </Card>
      <Card className="flex flex-col gap-3">
        <h3 className={doc.h3}>{t("timeline.title")}</h3>
        <Timeline aria-label={t("timeline.label")}>
          {STEPS.map((state) => (
            <TimelineStep
              key={state}
              state={state}
              stateLabel={t(`timeline.states.${state}`)}
            >
              {t(`timeline.steps.${state}`)}
            </TimelineStep>
          ))}
        </Timeline>
      </Card>
    </div>
  );
}
// The additions page's list group: RankBadge, IconTile, RuleRow and the Timeline with its four step states.
