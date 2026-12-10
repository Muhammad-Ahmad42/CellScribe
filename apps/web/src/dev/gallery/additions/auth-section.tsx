import { getTranslations } from "next-intl/server";

import { AuthCard } from "@/components/layout/auth-card";
import { AuthShell } from "@/components/layout/auth-shell";
import { SkipLink } from "@/components/layout/skip-link";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { infoGlyph } from "@/components/ui/icons";
import { LabelledDivider } from "@/components/ui/labelled-divider";

import { doc } from "../doc-styles";

export async function AuthSection() {
  const t = await getTranslations("gallery.additions.auth");
  return (
    <div className="flex flex-col gap-4">
      <div
        className={`${doc.stage} h-(--doc-additions-auth-height) transform-gpu`}
      >
        <AuthShell
          className="h-full min-h-0"
          footer={<span>{t("footer")}</span>}
        >
          <AuthCard
            title={t("title")}
            description={t("description")}
            banner={
              <Banner tone="info" icon={infoGlyph} compact>
                {t("banner")}
              </Banner>
            }
          >
            <Button kind="primary" block>
              {t("primary")}
            </Button>
            <LabelledDivider label={t("or")} />
            <Button block>{t("secondary")}</Button>
          </AuthCard>
        </AuthShell>
      </div>
      <p className={doc.note}>{t("skipNote")}</p>
      <SkipLink label={t("skip")} />
    </div>
  );
}
// The additions page's sign-in group: a compact AuthCard in AuthShell, and the SkipLink, which shows when it takes focus.
