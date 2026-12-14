import { useState } from "react";
import { View } from "react-native";

import { Screen } from "@/components/screen";

import { useRunScreen } from "../hooks/use-run-screen";
import { useSaidText } from "../hooks/use-said";
import { sessionControls, usePermissionSteps } from "../hooks/use-session";
import { useSessionNavigation } from "../hooks/use-session-navigation";
import { runControls, useSelectPoint } from "../hooks/use-test-run";
import type { VisitContext } from "../schemas/session";
import { Announcer } from "./announcer";
import { NoticeToast } from "./notice-toast";
import { PermissionSheet } from "./permission-sheet";
import { RunActionBar } from "./run-action-bar";
import { RunList } from "./run-list";
import { StopSessionSheet } from "./stop-session-sheet";

type RunScreenProps = { context: VisitContext; visitId: string };

export function RunScreen({ context, visitId }: RunScreenProps) {
  const nav = useSessionNavigation(visitId);
  const view = useRunScreen(context);
  const steps = usePermissionSteps();
  const select = useSelectPoint();
  const said = useSaidText();
  const [asking, setAsking] = useState(false);
  const stop = async () => {
    setAsking(false);
    const sessionId = await sessionControls.stop();
    if (sessionId) nav.result(sessionId);
  };
  const reload = () => void runControls.load();
  const on = {
    startTests: () => void runControls.start(),
    stopTests: runControls.stop,
    stopSession: () => (view.untested > 0 ? setAsking(true) : void stop()),
    startSession: () => void sessionControls.start().then(reload),
    startRoute: () => void runControls.startRoute(),
    stopRoute: runControls.stopRoute,
  };
  const bar = (
    <RunActionBar
      bar={view.bar}
      blocked={view.blocked}
      viewOnly={view.viewOnly}
      busy={steps.starting}
      on={on}
    />
  );
  return (
    <Screen scroll={false} bar={bar}>
      <View className="flex-1">
        <RunList
          context={context}
          view={view}
          onBack={nav.back}
          onRadio={nav.radio}
          onSelect={select}
        />
        <NoticeToast />
      </View>
      <StopSessionSheet
        untested={asking ? view.untested : null}
        onStop={() => void stop()}
        onKeep={() => setAsking(false)}
      />
      <PermissionSheet
        ask={steps.ask}
        onAnswer={(accept) => void sessionControls.answer(accept).then(reload)}
      />
      <Announcer text={said.text} stamp={said.stamp} urgent={said.urgent} />
    </Screen>
  );
}
// K5's ready screen: the run list, the action bar by state, the stop sheet, the permission sheets, the toast and the live region.
