import { CalendarDays, CircleAlert, CloudOff } from "lucide-react-native";
import { View } from "react-native";
import { useTranslations } from "use-intl";

import { EmptyState } from "@/components/empty-state";
import { OFFLINE_TYPE, traceReference } from "@/lib/http/problem";

import {
  useDownloadSteps,
  useRetryDownload,
  useTodayError,
  useTodayStatus,
} from "../hooks/use-today-visits";
import { FirstDownloadCard } from "./first-download-card";
import { TodaySkeleton } from "./today-skeleton";

type TodayPlaceholderProps = { onCheck: () => void };

export function TodayPlaceholder({ onCheck }: TodayPlaceholderProps) {
  const t = useTranslations("visits");
  const tc = useTranslations("common");
  const status = useTodayStatus();
  const steps = useDownloadSteps();
  const error = useTodayError();
  const retry = useRetryDownload();
  if (status === "idle" || status === "loading") return <TodaySkeleton />;
  if (status === "downloading") {
    return (
      <View className="px-4 pt-3">
        <FirstDownloadCard steps={steps} />
      </View>
    );
  }
  const again = { label: tc("tryAgain"), onPress: () => void retry() };
  if (status === "error" && error?.type === OFFLINE_TYPE) {
    return (
      <EmptyState
        icon={CloudOff}
        title={t("download.offlineTitle")}
        body={t("download.offlineBody")}
        action={again}
      />
    );
  }
  if (status === "error") {
    const trace = error ? traceReference(error) : null;
    return (
      <EmptyState
        icon={CircleAlert}
        title={t("download.failedTitle")}
        body={t("download.failedBody", { cause: `${error?.title ?? ""}.` })}
        action={again}
        detail={trace ? tc("reference", { traceId: trace }) : undefined}
      />
    );
  }
  return (
    <EmptyState
      icon={CalendarDays}
      title={t("empty.title")}
      body={t("empty.body")}
      action={{ label: t("today.checkForVisits"), onPress: onCheck }}
    />
  );
}
// What K2's list shows with no rows: loading skeletons, the first download, its offline and failed states, or no visits today.
