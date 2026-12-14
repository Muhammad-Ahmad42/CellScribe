import { Text } from "react-native";
import { useTranslations } from "use-intl";

import { ActionBar } from "@/components/action-bar";
import { ListRow } from "@/components/list-row";
import { Screen } from "@/components/screen";
import { useRemovalNotice, useSessionStatus } from "@/lib/session/hooks";

import {
  useEnrolment,
  useEnrolmentActions,
  useReadServerOnOpen,
} from "../hooks/use-enrolment";
import { hostOf } from "../schemas/field-config";
import { EnrolmentBanner } from "./enrolment-banner";
import { EnrolmentHead } from "./enrolment-head";
import { FullStep } from "./full-step";
import { RemovalBanner } from "./removal-banner";
import { ScreenLockStep } from "./screen-lock-step";
import { UpdateStep } from "./update-step";

export function StartStep() {
  const t = useTranslations("enrolment");
  const common = useTranslations("common");
  useReadServerOnOpen();
  const actions = useEnrolmentActions();
  const { config, server, customServer, banner, busy, connected, fullStep } =
    useEnrolment((state) => state);
  const notice = useRemovalNotice();
  const expired = useSessionStatus() === "expired";
  const serverName = config?.server_name ?? hostOf(server);
  if (fullStep === "noScreenLock") return <ScreenLockStep />;
  if (fullStep === "tooOld" && config)
    return (
      <UpdateStep serverName={serverName} minVersion={config.min_app_version} />
    );
  if (expired)
    return (
      <FullStep
        title={t("full.expiredTitle")}
        line={t("full.expiredLine")}
        primary={{
          label: t("start.signIn"),
          onPress: () => void actions.signIn(),
        }}
      />
    );
  const bar = (
    <ActionBar
      secondary={{
        kind: "tertiary",
        label: t("start.useAnotherServer"),
        onPress: actions.openServer,
      }}
      primary={{
        label: t("start.signIn"),
        onPress: () => void actions.signIn(),
        loading: busy === "checking" || busy === "opening",
        disabled: !connected,
        reason: connected ? undefined : t("start.needsConnection"),
      }}
    />
  );
  return (
    <Screen bar={bar}>
      <EnrolmentHead title={t("start.title")} line={t("start.line")} />
      {banner ? (
        <EnrolmentBanner
          banner={banner}
          values={{ serverName }}
          action={
            banner.key === "unreachable"
              ? { label: common("tryAgain"), onPress: actions.retryServer }
              : undefined
          }
        />
      ) : notice ? (
        <RemovalBanner notice={notice} />
      ) : null}
      {customServer && config ? (
        <ListRow
          title={t("start.server")}
          value={config.server_name}
          meta={hostOf(server)}
        />
      ) : null}
      <Text className="text-meta text-text-muted">{t("start.note")}</Text>
    </Screen>
  );
}
// K1's start: the head, one banner, the server row for another server, the offline note, and "Sign in" in the bar.
