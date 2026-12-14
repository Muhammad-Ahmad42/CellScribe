import type { ReactNode } from "react";
import { Text } from "react-native";
import { useTranslations } from "use-intl";

import { Banner } from "@/components/banner";
import type { RemovalNotice } from "@/lib/session/session-schema";

export function RemovalBanner({ notice }: { notice: RemovalNotice }) {
  const t = useTranslations("enrolment.banner");
  const bold = (chunks: ReactNode) => (
    <Text className="font-semibold">{chunks}</Text>
  );
  if (notice.reason === "signedOut")
    return <Banner tone="info">{t.rich("signedOut", { b: bold })}</Banner>;
  return (
    <Banner
      tone="warning"
      detail={
        notice.deletedCount > 0
          ? t("removedCount", { count: notice.deletedCount })
          : undefined
      }
    >
      {t.rich("removed", { workspaceName: notice.workspaceName, b: bold })}
    </Banner>
  );
}
// The start step's notice after a wipe: the phone was removed from its workspace, or the person signed out.
