import { CircleAlert, SearchX } from "lucide-react-native";
import { View } from "react-native";
import { useTranslations } from "use-intl";

import { EmptyState } from "@/components/empty-state";
import { Screen } from "@/components/screen";
import { Skeleton } from "@/components/skeleton";

import { useResultScreen } from "../hooks/use-result-screen";
import { useLoadResult } from "../hooks/use-session-result";
import { Announcer } from "./announcer";
import { NoticeToast } from "./notice-toast";
import { ResultActionBar } from "./result-action-bar";
import { ResultList } from "./result-list";

type TestResultViewProps = { visitId: string; sessionId: string };

export function TestResultView({ visitId, sessionId }: TestResultViewProps) {
  const t = useTranslations("session.result");
  const tg = useTranslations("session.gates");
  const screen = useResultScreen(visitId, sessionId);
  const load = useLoadResult();
  const { result, nav } = screen;
  if (screen.status === "missing") {
    const back = { label: t("backVisit"), onPress: nav.visit };
    return (
      <Screen>
        <EmptyState
          icon={SearchX}
          title={t("missingTitle")}
          body={t("missingBody")}
          action={back}
        />
      </Screen>
    );
  }
  if (screen.status === "error") {
    const again = {
      label: tg("tryAgain"),
      onPress: () => void load(sessionId),
    };
    return (
      <Screen>
        <EmptyState
          icon={CircleAlert}
          title={t("errorTitle")}
          body={t("errorBody")}
          action={again}
        />
      </Screen>
    );
  }
  if (!result || screen.status !== "ready") {
    return (
      <Screen>
        <Skeleton shape="h-24 w-full" />
        <Skeleton shape="h-48 w-full" />
      </Screen>
    );
  }
  const bar = (
    <ResultActionBar
      saved={screen.saved}
      saving={screen.saving}
      canSave={screen.canSave}
      onSave={screen.save}
      onRunAgain={() => nav.tests()}
      onBackToVisit={nav.visit}
    />
  );
  return (
    <Screen scroll={false} bar={bar}>
      <View className="flex-1">
        <ResultList
          result={result}
          line={screen.line}
          saved={screen.saved}
          canSave={screen.canSave}
          onBack={screen.leave}
          onRunAgainAt={(pointId) => nav.tests(pointId)}
          onOpenQueue={nav.sync}
        />
        <NoticeToast />
      </View>
      <Announcer text={screen.said.text} stamp={screen.said.stamp} urgent />
    </Screen>
  );
}
// K6 Test result: one session's results per point with the radio at the same moment, saving them, and their sync state.
