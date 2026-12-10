import { getTranslations } from "next-intl/server";

import { BottomBar } from "@/components/layout/bottom-bar";
import { BottomItem } from "@/components/layout/bottom-item";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import {
  calendarGlyph,
  circleCheckGlyph,
  rotateCwGlyph,
  slidersHorizontalGlyph,
} from "@/components/ui/icons";

import { doc } from "../doc-styles";
import { GalleryLink } from "./gallery-link";
import { PHONE_FRAME } from "./phone-stage";
import { StageCaption } from "./stage-caption";

const VISITS = ["first", "second"] as const;

export async function FieldStage() {
  const t = await getTranslations("gallery.navigation.smaller.field");
  return (
    <div className="flex flex-col gap-(--doc-navigation-stage-gap)">
      <div className={PHONE_FRAME}>
        <div className="flex h-12 items-center justify-between border-b border-border px-(--doc-navigation-field-inline)">
          <span className="text-(length:--text-body-mobile) font-semibold">
            {t("today")}
          </span>
          <span className={`${doc.note} flex items-center gap-1`}>
            <Icon glyph={circleCheckGlyph} size="sm" className="text-success" />
            {t("synced")}
          </span>
        </div>
        <div className="flex flex-1 flex-col gap-2 p-(--doc-navigation-sketch-pad-phone)">
          {VISITS.map((visit) => (
            <Card
              key={visit}
              className="flex flex-col gap-(--doc-navigation-field-gap) p-3"
            >
              <span className="text-head-count tabular-nums">
                {t(`visits.${visit}.time`)}
              </span>
              <span className="font-medium">{t(`visits.${visit}.site`)}</span>
              <span className={doc.note}>{t(`visits.${visit}.detail`)}</span>
            </Card>
          ))}
        </div>
        <BottomBar label={t("label")}>
          <BottomItem
            label={t("today")}
            href="#today"
            icon={calendarGlyph}
            current
            link={GalleryLink}
          />
          <BottomItem
            label={t("sync")}
            href="#sync"
            icon={rotateCwGlyph}
            link={GalleryLink}
          />
          <BottomItem
            label={t("settings")}
            href="#settings"
            icon={slidersHorizontalGlyph}
            link={GalleryLink}
          />
        </BottomBar>
      </div>
      <StageCaption name={t("name")} note={t("note")} />
    </div>
  );
}
// The Navigation board's field app stage: today's visits above the field app's three-place bottom bar.
