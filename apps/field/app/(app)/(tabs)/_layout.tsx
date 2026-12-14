import { Tabs } from "expo-router";
import { CalendarDays, RefreshCw, Settings } from "lucide-react-native";
import { useEffect } from "react";
import { useTranslations } from "use-intl";

import { TabIcon } from "@/components/tab-icon";
import { useLoadSync, useSyncBadge } from "@/lib/sync/hooks";
import { useThemeColors } from "@/lib/theme/colors";

export default function TabsLayout() {
  const t = useTranslations("tabs");
  const colors = useThemeColors();
  const badge = useSyncBadge();
  const loadSync = useLoadSync();
  useEffect(() => {
    void loadSync();
  }, [loadSync]);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
      }}
    >
      <Tabs.Screen name="today" options={{ title: t("today"), tabBarIcon: ({ color }) => <TabIcon glyph={CalendarDays} color={color} /> }} />
      <Tabs.Screen
        name="sync"
        options={{
          title: t("sync"),
          tabBarIcon: ({ color }) => <TabIcon glyph={RefreshCw} color={color} />,
          tabBarBadge: badge.count > 0 ? badge.count : undefined,
          tabBarBadgeStyle: { backgroundColor: badge.critical ? colors.critical : colors.neutral, color: colors.onInverse },
          tabBarAccessibilityLabel: `${t("sync")}, ${t("syncCount", { count: badge.count })}`,
        }}
      />
      <Tabs.Screen name="settings" options={{ title: t("settings"), tabBarIcon: ({ color }) => <TabIcon glyph={Settings} color={color} /> }} />
    </Tabs>
  );
}
// The tab layout: Today, Sync with its count (critical when an item failed) and Settings, coloured from the tokens.
