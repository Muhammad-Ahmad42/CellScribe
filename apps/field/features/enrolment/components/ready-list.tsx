import { CircleCheck, LockKeyhole } from "lucide-react-native";
import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { ActionBar } from "@/components/action-bar";
import { ListRow } from "@/components/list-row";
import { Pill } from "@/components/pill";
import { Screen } from "@/components/screen";

import { useEnrolment, useEnrolmentActions } from "../hooks/use-enrolment";
import { EnrolmentBanner } from "./enrolment-banner";
import { EnrolmentHead } from "./enrolment-head";

export function ReadyList() {
  const t = useTranslations("enrolment.ready");
  const common = useTranslations("common");
  const actions = useEnrolmentActions();
  const enrolled = useEnrolment((state) => state.enrolled);
  const banner = useEnrolment((state) => state.banner);
  const settingUp = useEnrolment((state) => state.busy === "settingUp");
  if (!enrolled) {
    const bar = (
      <ActionBar
        primary={{
          label: common("tryAgain"),
          onPress: () => void actions.retrySetUp(),
          loading: settingUp,
        }}
      />
    );
    return (
      <Screen bar={bar}>
        <EnrolmentHead title={t("settingUpTitle")} line={t("settingUpLine")} />
        {banner ? <EnrolmentBanner banner={banner} values={{}} /> : null}
      </Screen>
    );
  }
  const values = { workspaceName: enrolled.workspaceName, name: enrolled.name };
  return (
    <Screen
      bar={
        <ActionBar
          primary={{ label: t("openToday"), onPress: actions.openToday }}
        />
      }
    >
      <EnrolmentHead title={t("title")} line={t("line", values)} />
      <View className="w-full overflow-hidden rounded-lg border border-border bg-surface-1">
        <ListRow
          title={t("enrolledTo", values)}
          trailing={
            <Pill tone="success" icon={CircleCheck} label={t("done")} />
          }
        />
        <View className="h-hairline bg-border" />
        <ListRow
          title={t("data")}
          trailing={
            <Pill tone="success" icon={LockKeyhole} label={t("encrypted")} />
          }
        />
      </View>
      <Text className="text-meta text-text-muted">{t("note")}</Text>
    </Screen>
  );
}
// K1's last step: setting up the phone, its failure with "Try again", then the phone ready with "Open today".
