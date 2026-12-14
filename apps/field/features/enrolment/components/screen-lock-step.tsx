import { Linking } from "react-native";
import { useState } from "react";
import { useTranslations } from "use-intl";

import { useEnrolmentActions } from "../hooks/use-enrolment";
import { FullStep } from "./full-step";

const SECURITY_SETTINGS = "android.settings.SECURITY_SETTINGS";

export function ScreenLockStep() {
  const t = useTranslations("enrolment.full");
  const actions = useEnrolmentActions();
  const [fallback, setFallback] = useState(false);
  const openSettings = () =>
    Linking.sendIntent(SECURITY_SETTINGS).catch(() => setFallback(true));
  return (
    <FullStep
      title={t("noScreenLockTitle")}
      line={t("noScreenLockLine")}
      note={fallback ? t("securityFallback") : undefined}
      secondary={{ label: t("checkAgain"), onPress: actions.checkScreenLock }}
      primary={{ label: t("openSecurity"), onPress: () => void openSettings() }}
    />
  );
}
// K1's no-screen-lock step (P90): open the phone's security settings, or check again.
