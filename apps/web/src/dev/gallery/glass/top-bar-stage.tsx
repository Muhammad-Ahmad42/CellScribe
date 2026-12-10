import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import {
  octagonAlertGlyph,
  statusMinorGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import { GlassBar } from "./glass-bar";
import { GlassSpark } from "./glass-spark";
import { GlassStage } from "./glass-stage";
import { StatusList } from "./status-list";
import { UserMenu, type UserMenuWords } from "./user-menu";

const CELLS = [
  {
    key: "first",
    tone: "critical",
    status: "critical",
    icon: octagonAlertGlyph,
  },
  { key: "second", tone: "warning", status: "major", icon: triangleAlertGlyph },
  { key: "third", tone: "warning", status: "major", icon: triangleAlertGlyph },
  { key: "fourth", tone: "neutral", status: "minor", icon: statusMinorGlyph },
] as const;

const WORDS = [
  "name",
  "role",
  "profile",
  "preferences",
  "theme",
  "light",
  "dark",
  "signOut",
] as const;

export async function TopBarStage() {
  const t = await getTranslations("gallery.glass.over.bar");
  const m = await getTranslations("gallery.glass.over.menu");
  const words = Object.fromEntries(WORDS.map((key) => [key, m(key)])) as Omit<
    UserMenuWords,
    "label"
  >;
  const rows = CELLS.map(({ key, tone, status, icon }) => ({
    key,
    tone,
    icon,
    name: t(`cells.${key}`),
    status: t(status),
  }));
  return (
    <GlassStage theme="light" name={t("name")} note={t("note")}>
      <div className="absolute inset-x-0 top-(--doc-glass-content-top) flex flex-col gap-3 px-4">
        <Card className="flex flex-col gap-2 p-(--doc-glass-card-pad)">
          <CardHead level={3} title={t("kpi")}>
            <Pill tone="critical" icon={octagonAlertGlyph}>
              {t("critical")}
            </Pill>
          </CardHead>
          <GlassSpark />
        </Card>
        <StatusList rows={rows} />
      </div>
      <GlassBar
        title={t("title")}
        bell={t("bell")}
        account={t("account")}
        initials={t("initials")}
      />
      <UserMenu words={{ ...words, label: t("account") }} />
    </GlassStage>
  );
}
// The Glass board's first stage: cards scrolled under the glass top bar, with the user menu open over them.
