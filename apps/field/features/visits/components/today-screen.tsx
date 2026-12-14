import { useRouter } from "expo-router";
import { useEffect } from "react";
import { FlatList, RefreshControl, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { ActionBar } from "@/components/action-bar";
import { Screen } from "@/components/screen";
import { useSyncSummary } from "@/lib/sync/hooks";
import { useThemeColors } from "@/lib/theme/colors";

import { useRefreshVisits } from "../hooks/use-refresh-visits";
import {
  useLoadToday,
  useNextVisit,
  useSetTodayNotice,
  useTodayData,
  useTodayNotice,
  useTodayStatus,
} from "../hooks/use-today-visits";
import { useVisitFormat } from "../hooks/use-visit-format";
import { TodayHeader } from "./today-header";
import { TodayNotice } from "./today-notice";
import { TodayPlaceholder } from "./today-placeholder";
import { VisitRow } from "./visit-row";

export function TodayScreen() {
  const t = useTranslations("visits.today");
  const router = useRouter();
  const colors = useThemeColors();
  const format = useVisitFormat();
  const status = useTodayStatus();
  const data = useTodayData();
  const notice = useTodayNotice();
  const setNotice = useSetTodayNotice();
  const summary = useSyncSummary();
  const next = useNextVisit();
  const load = useLoadToday();
  const { refreshing, refresh } = useRefreshVisits();
  useEffect(() => {
    if (status === "idle") void load();
  }, [load, status]);
  const visits = status === "ready" ? (data?.visits ?? []) : [];
  const asOf =
    data?.as_of ?? summary?.last_synced_at ?? new Date().toISOString();
  const open = (visitId: string) => router.push(`/visits/${visitId}`);
  const bar = next ? (
    <ActionBar
      primary={{ label: t("openNext"), onPress: () => open(next.id) }}
    />
  ) : null;
  return (
    <Screen
      scroll={false}
      edges={["top"]}
      bar={status === "ready" ? bar : null}
    >
      <FlatList
        data={visits}
        keyExtractor={(visit) => visit.id}
        accessibilityActions={[
          { name: "checkForVisits", label: t("checkAction") },
        ]}
        onAccessibilityAction={() => void refresh()}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListHeaderComponent={
          <View className="w-full">
            <TodayHeader
              data={data}
              asOf={asOf}
              summary={summary}
              onOpenSync={() => router.navigate("/sync")}
            />
            {visits.length > 0 ? (
              <Text className="px-4 pb-1 pt-4 text-secondary text-text-muted">
                {t("section", { count: visits.length, zone: format.zone })}
              </Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={<TodayPlaceholder onCheck={() => void refresh()} />}
        ItemSeparatorComponent={() => (
          <View className="ms-4 h-hairline bg-border" />
        )}
        renderItem={({ item }) => (
          <VisitRow
            visit={item}
            offline={summary?.connection === "none"}
            onOpen={open}
          />
        )}
      />
      {notice ? (
        <TodayNotice notice={notice} onDismiss={() => setNotice(null)} />
      ) : null}
    </Screen>
  );
}
// K2 Today: today's visits under the header, strip and banners, with pull to refresh, the toast and "Open next visit".
