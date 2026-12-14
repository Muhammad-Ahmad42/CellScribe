import { FlatList, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Card } from "@/components/card";

import { useRadioReading, useRadioStatus } from "../hooks/use-live-radio";
import { useCanRecord } from "../hooks/use-session";
import type { useRunScreen } from "../hooks/use-run-screen";
import type { VisitContext } from "../schemas/session";
import { CurrentTestCard } from "./current-test-card";
import { PointRow } from "./point-row";
import { RadioHeader } from "./radio-header";
import { RadioStrip } from "./radio-strip";
import { RouteCard } from "./route-card";
import { RunBanners } from "./run-banners";
import { ScriptRow } from "./script-row";
import { SessionFacts } from "./session-facts";
import { SessionFixtureMenu } from "./session-fixture-menu";

type RunListProps = {
  context: VisitContext;
  view: ReturnType<typeof useRunScreen>;
  onBack: () => void;
  onRadio: () => void;
  onSelect: (pointId: string) => void;
};

export function RunList({
  context,
  view,
  onBack,
  onRadio,
  onSelect,
}: RunListProps) {
  const t = useTranslations("session.tests");
  const reading = useRadioReading();
  const radio = useRadioStatus();
  const canRecord = useCanRecord();
  const plan = context.plan?.name ?? "";
  const route = context.plan?.mode === "route";
  const title = view.running
    ? t("titleRunning", { plan: plan.toLocaleLowerCase("en-GB") })
    : plan;
  const ios = radio === "unavailable";
  const header = (
    <View className="w-full gap-6 pb-3">
      <RadioHeader
        title={title}
        reading={reading}
        session={context.session}
        onBack={onBack}
      />
      {ios ? (
        <Text className="text-secondary text-text-muted">{t("iosLine")}</Text>
      ) : (
        <RadioStrip reading={reading} onOpen={onRadio} />
      )}
      <RunBanners
        context={context}
        lostAt={view.run.lostAt}
        lostKind={view.run.stoppedKind}
        point={view.selected}
        canRecord={canRecord}
      />
      <CurrentTestCard
        card={view.card}
        running={view.running}
        cycle={view.route.running ? view.route.cycles + 1 : null}
        pointNumber={view.selected?.number ?? 1}
        points={context.points.length}
      />
      <Card title={t("script")}>
        {view.tests.map((kind) => (
          <ScriptRow
            key={kind}
            kind={kind}
            result={view.resultFor(kind)}
            running={view.running?.kind === kind}
          />
        ))}
      </Card>
      {route ? <RouteCard route={view.route} /> : null}
      {!route && context.points.length > 0 ? (
        <Text
          accessibilityRole="header"
          className="text-section-heading text-text"
        >
          {t("points")}
        </Text>
      ) : null}
    </View>
  );
  const footer = (
    <View className="w-full gap-6 pt-6">
      <SessionFacts context={context} kind="run" />
      <SessionFixtureMenu />
    </View>
  );
  return (
    <FlatList
      data={route ? [] : context.points}
      keyExtractor={(point) => point.id}
      renderItem={({ item }) => (
        <PointRow
          point={item}
          state={view.pointState(item.id)}
          selected={item.id === view.run.selectedPointId}
          disabled={view.running !== null}
          onSelect={() => onSelect(item.id)}
        />
      )}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      contentContainerClassName="px-4 pb-6 pt-8"
    />
  );
}
// K5's scrolling body as one FlatList (06c §8.1): header, radio strip, banner, current test and script above the points, the facts below.
