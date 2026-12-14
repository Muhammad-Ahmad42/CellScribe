import type { ReactNode } from "react";
import { Text } from "react-native";
import { useTranslations } from "use-intl";

import { Banner } from "@/components/banner";
import { useDeviceSession } from "@/lib/session/hooks";
import { useLoadSync } from "@/lib/sync/hooks";

import { useRefreshDetails } from "../hooks/use-settings";
import { useSignOutState } from "../hooks/use-sign-out-state";
import { announce } from "../lib/announce";

const bold = (chunks: ReactNode) => (
  <Text className="font-semibold">{chunks}</Text>
);

export function AccessBanner() {
  const t = useTranslations("settings.access");
  const { accessChanged } = useSignOutState();
  const refresh = useRefreshDetails();
  const loadSync = useLoadSync();
  const workspaceName = useDeviceSession()?.workspace.name ?? "";
  if (!accessChanged) return null;
  const checkAgain = async () => {
    const back = await refresh();
    if (back) await loadSync();
    announce(back ? t("syncingAgain") : t("stillNoAccess"));
  };
  return (
    <Banner
      tone="critical"
      action={{ label: t("checkAgain"), onPress: () => void checkAgain() }}
    >
      {t.rich("stopped", { b: bold, workspaceName })}
    </Banner>
  );
}
// The changed-access banner at the top of K9, as K2's and K8's, with "Check again".
