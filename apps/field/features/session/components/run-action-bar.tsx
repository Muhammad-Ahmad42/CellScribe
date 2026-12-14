import { useTranslations } from "use-intl";

import { ActionBar } from "@/components/action-bar";

import type { BarState } from "../lib/run-view";

export type RunHandlers = {
  startTests: () => void;
  stopTests: () => void;
  stopSession: () => void;
  startSession: () => void;
  startRoute: () => void;
  stopRoute: () => void;
};

type RunActionBarProps = {
  bar: BarState;
  blocked: string | null;
  viewOnly: boolean;
  busy: boolean;
  on: RunHandlers;
};

export function RunActionBar({
  bar,
  blocked,
  viewOnly,
  busy,
  on,
}: RunActionBarProps) {
  const t = useTranslations("session.runActions");
  const blockedProps = {
    disabled: blocked !== null,
    reason: blocked ?? undefined,
  };
  const stopSession = {
    label: t("stopSession"),
    onPress: on.stopSession,
    disabled: viewOnly,
    reason: viewOnly ? t("viewOnly") : undefined,
  };
  switch (bar) {
    case "running":
      return (
        <ActionBar primary={{ label: t("stopTests"), onPress: on.stopTests }} />
      );
    case "routeRunning":
      return (
        <ActionBar primary={{ label: t("stopRoute"), onPress: on.stopRoute }} />
      );
    case "allDone":
    case "lostOnly":
      return <ActionBar primary={stopSession} />;
    case "startSession":
      return (
        <ActionBar
          primary={{
            label: t("startSession"),
            onPress: on.startSession,
            loading: busy,
            ...blockedProps,
          }}
        />
      );
    case "route":
      return (
        <ActionBar
          primary={{
            label: t("startRoute"),
            onPress: on.startRoute,
            ...blockedProps,
          }}
          secondary={stopSession}
        />
      );
    case "rest":
      return (
        <ActionBar
          primary={{
            label: t("runRest"),
            onPress: on.startTests,
            ...blockedProps,
          }}
          secondary={stopSession}
        />
      );
    default:
      return (
        <ActionBar
          primary={{
            label: t("startTests"),
            onPress: on.startTests,
            loading: busy,
            ...blockedProps,
          }}
          secondary={stopSession}
        />
      );
  }
}
// K5's action bar by state: start or stop the tests, run the rest, the route's buttons, "Stop session", and "Start session" once saved.
