import { useFormatter, useTimeZone } from "use-intl";

export function useVisitFormat() {
  const format = useFormatter();
  const zone = useTimeZone() ?? "UTC";
  return {
    zone,
    time: (iso: string) =>
      format.dateTime(new Date(iso), {
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }),
    dayNumber: (iso: string) =>
      format.dateTime(new Date(iso), { day: "numeric" }),
    day: (iso: string) =>
      format.dateTime(new Date(iso), { day: "numeric", month: "short" }),
    longDay: (iso: string) =>
      format.dateTime(new Date(iso), {
        weekday: "long",
        day: "numeric",
        month: "short",
      }),
    spokenDay: (iso: string) =>
      format.dateTime(new Date(iso), {
        weekday: "long",
        day: "numeric",
        month: "long",
      }),
  };
}
// Times and days for K2 and K3 in the workspace's zone: "09:30", "17 Nov", "Wednesday 18 Nov".
