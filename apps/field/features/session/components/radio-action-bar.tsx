import { useTranslations } from "use-intl";

import { ActionBar } from "@/components/action-bar";

import type { FieldSession } from "../schemas/session";

type RadioActionBarProps = {
  session: FieldSession | null;
  canRecord: boolean;
  testRunning: boolean;
  busy: boolean;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onMark: () => void;
};

export function RadioActionBar(props: RadioActionBarProps) {
  const t = useTranslations("session.actions");
  const { session, canRecord, testRunning, busy } = props;
  const reason = canRecord ? undefined : t("viewOnly");
  const live = session?.state === "recording" || session?.state === "paused";
  if (!live) {
    return (
      <ActionBar
        primary={{
          label: t("start"),
          onPress: props.onStart,
          loading: busy,
          disabled: !canRecord,
          reason,
        }}
      />
    );
  }
  const paused = session.state === "paused";
  const pauseReason = testRunning ? t("pauseWhileTest") : reason;
  return (
    <ActionBar
      primary={{
        label: t("mark"),
        onPress: props.onMark,
        disabled: !canRecord,
        reason,
      }}
      secondary={{
        label: paused ? t("resume") : t("pause"),
        onPress: paused ? props.onResume : props.onPause,
        loading: busy,
        disabled: !canRecord || (!paused && testRunning),
        reason: pauseReason,
      }}
    />
  );
}
// K4's action bar: "Start session" with none running; otherwise "Mark a point" with "Pause" or "Resume", Pause disabled while a test runs.
