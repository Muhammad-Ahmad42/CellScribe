import { CircleAlert, ClipboardX } from "lucide-react-native";
import { useTranslations } from "use-intl";

import { EmptyState } from "@/components/empty-state";
import { Screen } from "@/components/screen";
import { Skeleton } from "@/components/skeleton";

import { useOpenRun } from "../hooks/use-open-run";
import { sessionControls } from "../hooks/use-session";
import { useSessionNavigation } from "../hooks/use-session-navigation";
import { runControls, useRunPhase, useRunStatus } from "../hooks/use-test-run";
import { RadioGate } from "./radio-gate";
import { RunScreen } from "./run-screen";

type RunTestsViewProps = { visitId: string; pointId: string | null };

const SKELETON = ["h-12", "h-24", "h-12", "h-12", "h-12", "h-12"];

export function RunTestsView({ visitId, pointId }: RunTestsViewProps) {
  const t = useTranslations("session");
  const nav = useSessionNavigation(visitId);
  const { status, context, steps } = useOpenRun(visitId, pointId);
  const runStatus = useRunStatus();
  const { phase } = useRunPhase();
  const gate = status === "missing" ? "missing" : steps.gate;
  if (gate) {
    const settings = () => void sessionControls.openSettings();
    return (
      <Screen>
        <RadioGate
          kind={gate}
          onBack={nav.back}
          onSettings={settings}
          onRunTests={nav.back}
          onRetry={nav.back}
        />
      </Screen>
    );
  }
  if (status === "error" || phase === "error") {
    const again = {
      label: t("gates.tryAgain"),
      onPress: () => void runControls.load(),
    };
    return (
      <Screen>
        <EmptyState
          icon={CircleAlert}
          title={t("tests.errorTitle")}
          body={t("tests.errorBody")}
          action={again}
        />
      </Screen>
    );
  }
  if (context && !context.plan) {
    const back = { label: t("common.back"), onPress: nav.back };
    return (
      <Screen>
        <EmptyState
          icon={ClipboardX}
          title={t("tests.noPlanTitle")}
          body={t("tests.noPlanBody")}
          action={back}
        />
      </Screen>
    );
  }
  if (!context || runStatus !== "ready") {
    return (
      <Screen>
        {SKELETON.map((shape, index) => (
          <Skeleton key={index} shape={`${shape} w-full`} />
        ))}
      </Screen>
    );
  }
  return <RunScreen context={context} visitId={visitId} />;
}
// K5 Run tests: the gates, engine error, no plan and loading, then the script at each point or on a route while recording.
