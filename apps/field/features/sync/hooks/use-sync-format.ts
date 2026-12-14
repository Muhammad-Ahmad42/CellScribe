import { useFormatter, useTranslations } from "use-intl";

import { sizeParts } from "../lib/size";

export function useSyncFormat() {
  const t = useTranslations("sync.format");
  const format = useFormatter();
  const day = (iso: string) =>
    format.dateTime(new Date(iso), { day: "numeric", month: "short" });
  const time = (iso: string) =>
    format.dateTime(new Date(iso), {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
  const size = (bytes: number) => {
    const parts = sizeParts(bytes);
    if (parts.unit === "under") return t("underKb");
    const value = format.number(parts.value, {
      maximumFractionDigits: parts.value < 10 ? 1 : 0,
    });
    return t(parts.unit, { value });
  };
  const when = (iso: string, now: string) =>
    day(iso) === day(now)
      ? t("today", { time: time(iso) })
      : t("onDay", { day: day(iso), time: time(iso) });
  const count = (value: number) => format.number(value);
  return { day, time, size, when, count };
}
// Formats for K8 in the workspace's zone: the day, the time, "today" or another day, sizes and counts.
