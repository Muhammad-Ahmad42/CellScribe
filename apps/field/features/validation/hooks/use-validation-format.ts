import { useFormatter, useTimeZone, useTranslations } from "use-intl";

import type { Unit } from "../schemas/validation";

const CLOCK = { hour: "2-digit", minute: "2-digit", hourCycle: "h23" } as const;
const FULL_DAY = { day: "numeric", month: "short", year: "numeric" } as const;

export function useValidationFormat() {
  const format = useFormatter();
  const t = useTranslations("validation.format");
  const zone = useTimeZone() ?? "UTC";
  const time = (iso: string) => format.dateTime(new Date(iso), CLOCK);
  const day = (iso: string) =>
    format.dateTime(new Date(iso), { day: "numeric", month: "short" });
  const fullDay = (iso: string) => format.dateTime(new Date(iso), FULL_DAY);
  const number = (value: number, fixed = false) =>
    format.number(value, {
      maximumFractionDigits: 1,
      minimumFractionDigits: fixed ? 1 : 0,
    });
  return {
    zone,
    time,
    day,
    dayTime: (iso: string) => t("dayTime", { day: day(iso), time: time(iso) }),
    fullDayTime: (iso: string) =>
      t("dayTime", { day: fullDay(iso), time: time(iso) }),
    figure: (value: number, unit: Unit, fixed = false) =>
      unit === "%"
        ? `${number(value, fixed)}%`
        : t("figure", { value: number(value, fixed), unit }),
    change: (value: number, unit: Unit) =>
      t("figure", {
        value: format.number(value, {
          maximumFractionDigits: 1,
          signDisplay: "exceptZero",
        }),
        unit,
      }),
    spokenFigure: (value: number, unit: Unit) =>
      t("spokenFigure", { value: number(value), unit }),
  };
}
// Times and figures for K7 in the workspace's zone: "18 Nov · 07:00", "96.4 Mbps", and the spoken units.
