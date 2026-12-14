import { useState } from "react";
import { FlatList, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Button } from "@/components/button";

import {
  useRadioReading,
  useRadioStale,
  useRadioStatus,
} from "../hooks/use-live-radio";
import { useCanRecord, usePermissionSteps } from "../hooks/use-session";
import type { VisitContext } from "../schemas/session";
import { NeighbourRow } from "./neighbour-row";
import { RadioBanners } from "./radio-banners";
import { RadioHeader } from "./radio-header";
import { ServingCellCard } from "./serving-cell-card";
import { SessionFacts } from "./session-facts";
import { SessionFixtureMenu } from "./session-fixture-menu";

const FIRST = 8;

type RadioListProps = { context: VisitContext; onBack: () => void };

export function RadioList({ context, onBack }: RadioListProps) {
  const t = useTranslations("session.radio");
  const reading = useRadioReading();
  const status = useRadioStatus();
  const stale = useRadioStale();
  const steps = usePermissionSteps();
  const canRecord = useCanRecord();
  const [all, setAll] = useState(false);
  const session = context.session;
  const neighbours = [...(reading?.neighbours ?? [])].sort(
    (a, b) => (b.rsrp ?? -999) - (a.rsrp ?? -999),
  );
  const shown = all ? neighbours : neighbours.slice(0, FIRST);
  const header = (
    <View className="w-full gap-6 pb-3">
      <RadioHeader
        title={t("title")}
        reading={reading}
        session={session}
        onBack={onBack}
      />
      <RadioBanners
        context={context}
        reading={reading}
        stale={stale}
        phoneStateSkipped={steps.phoneStateSkipped}
        canRecord={canRecord}
      />
      <ServingCellCard
        reading={reading}
        waiting={status === "waiting"}
        recording={session?.state === "recording"}
        issue={context.open_issue}
      />
      <View className="gap-2">
        <Text
          accessibilityRole="header"
          className="text-section-heading text-text"
        >
          {t("neighbours", { count: neighbours.length })}
        </Text>
        {reading && neighbours.length === 0 ? (
          <Text className="text-secondary text-text-muted">
            {t("noNeighbours")}
          </Text>
        ) : null}
      </View>
    </View>
  );
  const footer = (
    <View className="w-full gap-6 pt-3">
      {neighbours.length > FIRST ? (
        <Button
          kind="tertiary"
          label={
            all ? t("showFewer") : t("showAll", { count: neighbours.length })
          }
          onPress={() => setAll(!all)}
        />
      ) : null}
      <SessionFacts context={context} kind="radio" />
      <SessionFixtureMenu />
    </View>
  );
  return (
    <FlatList
      data={shown}
      keyExtractor={(item) => `${item.rat}-${item.pci}`}
      renderItem={({ item }) => <NeighbourRow neighbour={item} />}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      keyboardShouldPersistTaps="handled"
      contentContainerClassName="px-4 pb-6 pt-8"
    />
  );
}
// K4's scrolling body as one FlatList (06c §8.1): the header, banner and serving card above the neighbours, the session's facts below.
