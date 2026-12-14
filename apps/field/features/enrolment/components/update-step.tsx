import { useState } from "react";
import { Linking } from "react-native";
import { useTranslations } from "use-intl";

import { appVersion } from "@/lib/config/app-config";

import { FullStep } from "./full-step";

const PLAY_PAGE = "market://details?id=com.example.cellscribe.field";

type UpdateStepProps = {
  serverName: string;
  minVersion: string;
  enrolled?: boolean;
};

export function UpdateStep({
  serverName,
  minVersion,
  enrolled = false,
}: UpdateStepProps) {
  const t = useTranslations("update");
  const [failed, setFailed] = useState(false);
  const open = () => Linking.openURL(PLAY_PAGE).catch(() => setFailed(true));
  return (
    <FullStep
      title={t("title")}
      line={t("line", { serverName, minVersion, appVersion })}
      extra={enrolled ? t("kept") : undefined}
      note={failed ? t("playFailed") : t("help")}
      primary={{ label: t("openPlay"), onPress: () => void open() }}
    />
  );
}
// The update step: the app is older than the server allows (FA-9); before enrolment on K1, after it at /update, never a wipe.
