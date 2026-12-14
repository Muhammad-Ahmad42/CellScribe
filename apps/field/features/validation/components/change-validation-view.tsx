import { FlatList, RefreshControl, View } from "react-native";

import { useHasCapability } from "@/lib/session/hooks";

import { useRefreshing, useRefreshVerdict } from "../hooks/use-refresh-verdict";
import {
  useValidationVerdict,
  useVerdictChanged,
  useVerdictRead,
  useVerdictReadAt,
} from "../hooks/use-validation";
import { useValidationActions } from "../hooks/use-validation-actions";
import {
  hasVerdict,
  validationBar,
  verdictState,
} from "../lib/validation-view";
import type { Validation } from "../schemas/validation";
import { PointComparisonCard } from "./point-comparison-card";
import { RunsCard } from "./runs-card";
import { ValidationActionBar } from "./validation-action-bar";
import { ValidationListHeader } from "./validation-list-header";
import { ValidationToast } from "./validation-toast";
import { VerdictSheet } from "./verdict-sheet";

type ChangeValidationViewProps = { data: Validation; onRetry: () => void };

export function ChangeValidationView({
  data,
  onRetry,
}: ChangeValidationViewProps) {
  const verdict = useValidationVerdict();
  const read = useVerdictRead();
  const readAt = useVerdictReadAt();
  const changed = useVerdictChanged();
  const refresh = useRefreshVerdict();
  const refreshing = useRefreshing();
  const actions = useValidationActions(data.visit_id);
  const canRecord =
    useHasCapability("field_sessions.record") && data.can_record;
  const state = verdictState(data, verdict);
  const header = (
    <ValidationListHeader
      {...{ state, data, verdict, read, readAt, changed, canRecord, onRetry }}
      onBack={actions.back}
    />
  );
  return (
    <View className="flex-1">
      <FlatList
        data={data.points}
        keyExtractor={(point) => point.id}
        contentContainerClassName="grow px-4 pb-6 pt-8"
        ItemSeparatorComponent={() => <View className="h-6" />}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
          />
        }
        ListHeaderComponent={header}
        ListFooterComponent={
          <View className="pt-6">
            <RunsCard data={data} onOpenRun={actions.openRun} />
          </View>
        }
        renderItem={({ item }) => <PointComparisonCard point={item} />}
      />
      <ValidationActionBar
        bar={validationBar(state, verdict)}
        canRecord={canRecord}
        onAction={actions.onAction}
      />
      <ValidationToast />
      {hasVerdict(verdict) ? (
        <VerdictSheet
          open={actions.sheetOpen}
          verdict={verdict}
          onClose={actions.closeSheet}
        />
      ) : null}
    </View>
  );
}
// K7 Change validation: one FlatList with the verdict, banner and change above the point cards and the runs below, then the bar.
