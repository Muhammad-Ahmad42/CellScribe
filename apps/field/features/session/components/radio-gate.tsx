import {
  CalendarX,
  CircleAlert,
  LocateOff,
  MapPinOff,
  Smartphone,
} from "lucide-react-native";
import { useTranslations } from "use-intl";

import { EmptyState } from "@/components/empty-state";

export type RadioGateKind =
  "missing" | "refused" | "approximate" | "off" | "ios" | "error";

type RadioGateProps = {
  kind: RadioGateKind;
  onBack: () => void;
  onSettings: () => void;
  onRunTests: () => void;
  onRetry: () => void;
};

export function RadioGate({
  kind,
  onBack,
  onSettings,
  onRunTests,
  onRetry,
}: RadioGateProps) {
  const t = useTranslations("session");
  if (kind === "missing") {
    const back = { label: t("common.back"), onPress: onBack };
    return (
      <EmptyState
        icon={CalendarX}
        title={t("common.missingTitle")}
        body={t("common.missingBody")}
        action={back}
      />
    );
  }
  if (kind === "ios") {
    const run = { label: t("gates.runTests"), onPress: onRunTests };
    return (
      <EmptyState
        icon={Smartphone}
        title={t("gates.iosTitle")}
        body={t("gates.iosBody")}
        action={run}
      />
    );
  }
  if (kind === "error") {
    const again = { label: t("gates.tryAgain"), onPress: onRetry };
    return (
      <EmptyState
        icon={CircleAlert}
        title={t("gates.errorTitle")}
        body={t("gates.errorBody")}
        action={again}
      />
    );
  }
  if (kind === "off") {
    const open = { label: t("gates.openLocation"), onPress: onSettings };
    return (
      <EmptyState
        icon={MapPinOff}
        title={t("gates.offTitle")}
        body={t("gates.offBody")}
        action={open}
      />
    );
  }
  const body =
    kind === "approximate"
      ? `${t("gates.refusedBody")} ${t("gates.approximate")}`
      : t("gates.refusedBody");
  return (
    <EmptyState
      icon={LocateOff}
      title={t("gates.refusedTitle")}
      body={body}
      action={{ label: t("gates.openSettings"), onPress: onSettings }}
    />
  );
}
// The states that replace K4's readings: not assigned, precise location refused or approximate, location off, iOS, and a radio failure.
