import { useEffect } from "react";
import { View } from "react-native";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/screen";

import {
  useRadioListener,
  useRadioReading,
  useRadioStatus,
  useRetryRadio,
} from "../hooks/use-live-radio";
import { useRadioEvents, useSaidText } from "../hooks/use-said";
import {
  sessionControls,
  useLoadContext,
  usePermissionSteps,
  useSessionStatus,
  useVisitContext,
  useCanRecord,
} from "../hooks/use-session";
import { useSessionNavigation } from "../hooks/use-session-navigation";
import { useRunningTest } from "../hooks/use-test-run";
import { useSessionVariant } from "../hooks/use-variant";
import { Announcer } from "./announcer";
import { NoticeToast } from "./notice-toast";
import { PermissionSheet } from "./permission-sheet";
import { RadioActionBar } from "./radio-action-bar";
import { RadioGate, type RadioGateKind } from "./radio-gate";
import { RadioHeader } from "./radio-header";
import { RadioList } from "./radio-list";
import { ServingCellCard } from "./serving-cell-card";

function gateOf(
  status: string,
  gate: string | null,
  radio: string,
): RadioGateKind | null {
  if (status === "missing") return "missing";
  if (radio === "unavailable") return "ios";
  if (gate === "refused" || gate === "approximate" || gate === "off")
    return gate;
  return status === "error" || radio === "error" ? "error" : null;
}

export function RadioView({ visitId }: { visitId: string }) {
  const t = useTranslations("session.radio");
  const nav = useSessionNavigation(visitId);
  const status = useSessionStatus();
  const context = useVisitContext();
  const load = useLoadContext();
  const variant = useSessionVariant();
  const reading = useRadioReading();
  const radio = useRadioStatus();
  const retry = useRetryRadio();
  const steps = usePermissionSteps();
  const canRecord = useCanRecord();
  const running = useRunningTest();
  const said = useSaidText();
  useEffect(() => void load(visitId), [load, visitId, variant]);
  useRadioListener(status === "ready");
  useRadioEvents(reading);
  const gate = gateOf(status, steps.gate, radio);
  if (gate || !context) {
    const retryAll = () => (status === "error" ? void load(visitId) : retry());
    return (
      <Screen>
        <RadioHeader
          title={t("title")}
          reading={null}
          session={context?.session ?? null}
          onBack={nav.back}
        />
        {gate ? (
          <RadioGate
            kind={gate}
            onBack={nav.back}
            onSettings={() => void sessionControls.openSettings()}
            onRunTests={() => nav.tests()}
            onRetry={retryAll}
          />
        ) : (
          <ServingCellCard
            reading={null}
            waiting
            recording={false}
            issue={null}
          />
        )}
      </Screen>
    );
  }
  const bar = (
    <RadioActionBar
      session={context.session}
      canRecord={canRecord}
      testRunning={running !== null}
      busy={steps.busy || steps.starting}
      onStart={() => void sessionControls.start()}
      onPause={() => void sessionControls.pause()}
      onResume={() => void sessionControls.resume()}
      onMark={() => void sessionControls.mark(reading)}
    />
  );
  return (
    <Screen scroll={false} bar={bar}>
      <View className="flex-1">
        <RadioList context={context} onBack={nav.back} />
        <NoticeToast />
      </View>
      <PermissionSheet
        ask={steps.ask}
        onAnswer={(accept) => void sessionControls.answer(accept)}
      />
      <Announcer text={said.text} stamp={said.stamp} urgent={said.urgent} />
    </Screen>
  );
}
// K4 Radio view: the serving and neighbour cells live while a session records, its permission steps, gates, banners and action bar.
