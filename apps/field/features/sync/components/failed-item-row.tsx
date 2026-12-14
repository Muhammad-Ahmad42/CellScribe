import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Button } from "@/components/button";
import { useIsRetrying } from "@/lib/sync/queue-hooks";
import type { FailedItem } from "@/lib/sync/queue-schema";

import { useSyncFormat } from "../hooks/use-sync-format";

type FailedItemRowProps = {
  item: FailedItem;
  onRetry: (itemId: string) => void;
};

export function FailedItemRow({ item, onRetry }: FailedItemRowProps) {
  const t = useTranslations("sync.failed");
  const tc = useTranslations("common");
  const { count } = useSyncFormat();
  const retrying = useIsRetrying(item.item_id);
  const kind = t(`kind.${item.kind}`);
  const what = item.range
    ? t("range", {
        kind,
        from: count(item.range.from),
        to: count(item.range.to),
      })
    : kind;
  return (
    <View className="w-full gap-2 rounded-lg border border-border bg-surface-1 p-4 shadow-card">
      <Text className="text-body-mobile font-semibold text-text">
        {t("title", { label: item.visit_label, what })}
      </Text>
      <Text selectable className="text-secondary text-text">
        {item.detail}
      </Text>
      <Text selectable className="text-code text-text-muted">
        {tc("reference", { traceId: item.trace_id })}
      </Text>
      <Button
        kind="secondary"
        block
        label={t("retry")}
        loading={retrying}
        accessibilityHint={t("retryLabel", { what, label: item.visit_label })}
        onPress={() => onRetry(item.item_id)}
      />
    </View>
  );
}
// A failed item on K8: what was refused, the server's reason as written, the reference to copy, and its Retry.
