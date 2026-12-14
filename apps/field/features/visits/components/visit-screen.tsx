import { CalendarX, CircleAlert } from "lucide-react-native";
import { useEffect } from "react";
import { useTranslations } from "use-intl";

import { EmptyState } from "@/components/empty-state";
import { Screen } from "@/components/screen";

import {
  useFinishFailed,
  useFinishing,
  useLoadVisit,
  useVisitDetail,
  useVisitStatus,
} from "../hooks/use-visit";
import { useVisitActions } from "../hooks/use-visit-actions";
import { untestedPoints } from "../lib/visit-rules";
import { CellList } from "./cell-list";
import { FinishVisitSheet } from "./finish-visit-sheet";
import { ReasonCard } from "./reason-card";
import { TestPlanCard } from "./test-plan-card";
import { TestPointList } from "./test-point-list";
import { VisitActionBar } from "./visit-action-bar";
import { VisitBanners } from "./visit-banners";
import { VisitHeader } from "./visit-header";
import { VisitMapCard } from "./visit-map-card";
import { VisitSkeleton } from "./visit-skeleton";
import { VisitTestsList } from "./visit-tests-list";

type VisitScreenProps = { visitId: string };

export function VisitScreen({ visitId }: VisitScreenProps) {
  const t = useTranslations("visits");
  const tc = useTranslations("common");
  const status = useVisitStatus();
  const visit = useVisitDetail();
  const load = useLoadVisit();
  const finishing = useFinishing();
  const finishFailed = useFinishFailed();
  const actions = useVisitActions(visit);
  useEffect(() => {
    void load(visitId);
  }, [load, visitId]);
  if (status === "removed") {
    const back = { label: t("visit.back"), onPress: actions.back };
    return (
      <Screen>
        <EmptyState
          icon={CalendarX}
          title={t("states.removedTitle")}
          body={t("states.removedBody")}
          action={back}
        />
      </Screen>
    );
  }
  if (status === "error") {
    const again = { label: tc("tryAgain"), onPress: () => void load(visitId) };
    return (
      <Screen>
        <EmptyState
          icon={CircleAlert}
          title={t("states.errorTitle")}
          body={t("states.errorBody")}
          action={again}
        />
      </Screen>
    );
  }
  if (!visit || status !== "ready") {
    return (
      <Screen>
        <VisitSkeleton />
      </Screen>
    );
  }
  const bar = (
    <VisitActionBar
      visit={visit}
      busy={finishing}
      failed={finishFailed}
      onAction={actions.onAction}
    />
  );
  return (
    <Screen bar={bar}>
      <VisitHeader
        visit={visit}
        onBack={actions.back}
        onRadio={actions.radio}
      />
      <VisitBanners visit={visit} onOpenSync={actions.openSync} />
      <ReasonCard visit={visit} />
      <VisitMapCard visit={visit} />
      <TestPointList visit={visit} />
      <CellList cells={visit.cells} />
      <TestPlanCard visit={visit} />
      <VisitTestsList sessions={visit.sessions} onOpen={actions.openSession} />
      <FinishVisitSheet
        open={actions.asking}
        untested={untestedPoints(visit)}
        onKeepTesting={actions.keepTesting}
        onFinish={actions.finishNow}
      />
    </Screen>
  );
}
// K3 Visit: the header, banners, reason, map, points, cells, plan and tests in one scrolling column, with the action bar and finish sheet.
