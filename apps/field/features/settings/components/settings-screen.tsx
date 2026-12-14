import { useEffect, useState } from "react";
import { useTranslations } from "use-intl";

import { Banner } from "@/components/banner";
import { PageHeader } from "@/components/page-header";
import { Screen } from "@/components/screen";
import { useDeviceSession } from "@/lib/session/hooks";

import { useLoadSettings } from "../hooks/use-settings";
import { usePermissionOnReturn } from "../hooks/use-permission-on-return";
import { AboutSection } from "./about-section";
import { AccessBanner } from "./access-banner";
import { AccountSection } from "./account-section";
import { DisplaySection } from "./display-section";
import { NotificationsSection } from "./notifications-section";
import { PhoneSection } from "./phone-section";
import { SignOutSection } from "./sign-out-section";
import { SignOutSheet } from "./sign-out-sheet";
import { SpeedTestSection } from "./speed-test-section";
import { SyncSection } from "./sync-section";

export function SettingsScreen() {
  const t = useTranslations("settings");
  const session = useDeviceSession();
  const load = useLoadSettings();
  const [saveFailed, setSaveFailed] = useState(false);
  usePermissionOnReturn();
  useEffect(() => {
    void load();
  }, [load]);
  const line = session
    ? t("line", {
        workspaceName: session.workspace.name,
        zone: session.workspace.zone,
      })
    : undefined;
  return (
    <Screen edges={["top"]}>
      <PageHeader title={t("title")} line={line} />
      <AccessBanner />
      {saveFailed ? <Banner tone="critical">{t("saveFailed")}</Banner> : null}
      <DisplaySection onSaveFailed={() => setSaveFailed(true)} />
      <SyncSection />
      <NotificationsSection />
      <SpeedTestSection />
      <AccountSection />
      <PhoneSection />
      <AboutSection />
      <SignOutSection />
      <SignOutSheet />
    </Screen>
  );
}
// K9 Settings: the header, the changed-access banner, the eight sections in the inventory's order, and the sign-out Sheet.
